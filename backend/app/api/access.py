"""Routes for asking for access, proving an email, the owner's decision, and signing out."""
from typing import Literal

from fastapi import APIRouter, Depends, Form, HTTPException, Response
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from .. import config
from ..access import mail, pages, service
from ..access.model import AccessRequest, now
from .guards import SESSION_COOKIE, current_visitor

router = APIRouter(prefix="/api/access")
SECONDS_PER_DAY = 86400
COOKIE_LIFETIME_DAYS = 30  # the cookie only identifies the browser; access itself expires sooner
EMAIL_NOT_SENT = "We could not send the email just now. Please try again in a few minutes."


class AccessForm(BaseModel):
    first_name: str
    last_name: str
    email: str
    company: str


class CodeForm(BaseModel):
    request_id: str
    code: str


def _state(visitor: AccessRequest | None) -> dict:
    """What the interface needs to decide which screen to show."""
    if visitor is None:
        return {"status": "none"}
    open_now = visitor.access_is_open(now())
    status = "expired" if visitor.status == "approved" and not open_now else visitor.status
    return {
        "status": status,
        "first_name": visitor.first_name,
        "email": visitor.email,
        "is_owner": visitor.is_owner,
        "access_expires_at": visitor.access_expires_at.isoformat() if visitor.access_expires_at else None,
        "questions_left": visitor.questions_left(config.QUESTIONS_PER_ACCESS),
    }


@router.get("/me")
def me(visitor: AccessRequest | None = Depends(current_visitor)):
    return _state(visitor)


@router.post("/request")
async def request_access(form: AccessForm):
    try:
        request = await run_in_threadpool(service.request_access, form.first_name, form.last_name,
                                          form.email, form.company)
    except service.AccessRefused as refusal:
        raise HTTPException(400, str(refusal)) from refusal
    except mail.MailNotSent as failure:
        raise HTTPException(503, EMAIL_NOT_SENT) from failure
    return {"request_id": request.id, "email": request.email}


@router.post("/verify")
async def verify(form: CodeForm, response: Response):
    try:
        visitor, token = await run_in_threadpool(service.verify_code, form.request_id, form.code)
    except service.AccessRefused as refusal:
        raise HTTPException(400, str(refusal)) from refusal
    except mail.MailNotSent as failure:
        raise HTTPException(503, EMAIL_NOT_SENT) from failure
    # HttpOnly keeps the token away from page scripts; SameSite=Lax keeps other sites from using it.
    response.set_cookie(SESSION_COOKIE, token, max_age=COOKIE_LIFETIME_DAYS * SECONDS_PER_DAY,
                        httponly=True, secure=config.COOKIE_SECURE, samesite="lax", path="/")
    return _state(visitor)


@router.post("/sign-out")
def sign_out(response: Response, visitor: AccessRequest | None = Depends(current_visitor)):
    if visitor:
        service.store.update(visitor.id, session_hash="")
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"status": "none"}


@router.get("/decide", response_class=HTMLResponse)
def decision_page(token: str, decision: Literal["approve", "decline"]):
    request = service.request_for_decision(token)
    if request is None:
        page = pages.message_page("Link not valid", "This link was not issued by this site.")
        return HTMLResponse(page, 400)
    if request.status != "pending":
        return pages.result_page(request)
    return pages.confirm_page(request, token, decision)


@router.post("/decide", response_class=HTMLResponse)
async def decide(token: str = Form(...), decision: Literal["approve", "decline"] = Form(...)):
    try:
        request, emailed = await run_in_threadpool(service.decide, token, decision == "approve")
    except service.AccessRefused as refusal:
        return HTMLResponse(pages.message_page("Link not valid", str(refusal)), 400)
    return pages.result_page(request, emailed)
