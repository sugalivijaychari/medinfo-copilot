"""Routes for asking for access, proving an email, the owner's decision, and signing out."""
from typing import Any, Literal

from fastapi import APIRouter, Depends, Form, HTTPException, Query, Response
from fastapi.responses import HTMLResponse
from starlette.concurrency import run_in_threadpool

from .. import config
from ..access import mail, pages, service
from ..access.model import AccessRequest, now
from .guards import SESSION_COOKIE, current_visitor
from .schemas.access import AccessForm, AccessState, CodeForm, CodeSent
from .schemas.common import problem

router = APIRouter(prefix="/api/access", tags=["Access"])
SECONDS_PER_DAY = 86400
COOKIE_LIFETIME_DAYS = 30  # the cookie only identifies the browser; access itself expires sooner
EMAIL_NOT_SENT = "We could not send the email just now. Please try again in a few minutes."

REFUSED = problem("The step cannot go ahead. `detail` says why, in words meant for the visitor.",
                  "Please enter a valid email address.")
MAIL_FAILED = problem("The email could not be sent. Nothing was recorded, so the same call can be repeated.",
                      EMAIL_NOT_SENT)
# These routes answer with or without the cookie, so the reference shows it as optional.
SESSION_IS_OPTIONAL: dict[str, Any] = {"security": [{}, {"SessionCookie": []}]}
A_PAGE = {"content": {"text/html": {"schema": {"type": "string"}}}}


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


@router.get("/me", summary="Where this browser stands", response_model=AccessState,
            response_description="The state of this browser's request for access.",
            response_model_exclude_unset=True, openapi_extra=SESSION_IS_OPTIONAL)
def read_access_state(visitor: AccessRequest | None = Depends(current_visitor)):
    """Tells the interface which screen to show: the form, the code entry, the waiting page or
    the product. The waiting page calls it again every few seconds to learn of the owner's decision.
    """
    return _state(visitor)


@router.post("/request", summary="Ask for access", response_model=CodeSent,
             response_description="The code was emailed.",
             responses={400: REFUSED, 503: MAIL_FAILED},
             description=f"Emails a six-digit code to the address and records the request. The code is "
                         f"valid for {service.MINUTES_A_CODE_IS_VALID} minutes. An address can be sent "
                         f"{service.REQUESTS_PER_EMAIL_PER_HOUR} codes an hour.")
async def request_access(form: AccessForm):
    try:
        request = await run_in_threadpool(service.request_access, form.first_name, form.last_name,
                                          form.email, form.company)
    except service.AccessRefused as refusal:
        raise HTTPException(400, str(refusal)) from refusal
    except mail.MailNotSent as failure:
        raise HTTPException(503, EMAIL_NOT_SENT) from failure
    return {"request_id": request.id, "email": request.email}


@router.post("/verify", summary="Prove the email address", response_model=AccessState,
             response_model_exclude_unset=True,
             response_description="The code was right. The state is `approved` for the owner, `pending` "
                                  "for anyone else.",
             responses={200: {"headers": {"Set-Cookie": {
                 "description": f"The `{SESSION_COOKIE}` cookie: HttpOnly, SameSite=Lax, kept for "
                                f"{COOKIE_LIFETIME_DAYS} days.", "schema": {"type": "string"}}}},
                 400: problem("The code is wrong or expired, or too many wrong codes were tried.",
                              "That code is not right."),
                 503: MAIL_FAILED},
             description=f"Accepts the emailed code and signs this browser in by setting the session cookie. "
                         f"The owner's own address is let in at once. Anyone else becomes `pending`, and "
                         f"the owner is emailed a link to approve or decline. A request allows "
                         f"{service.WRONG_CODES_ALLOWED} wrong codes.")
async def verify_code(form: CodeForm, response: Response):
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


@router.post("/sign-out", summary="Sign out", response_model=AccessState,
             response_model_exclude_unset=True, openapi_extra=SESSION_IS_OPTIONAL,
             response_description="Signed out, or nobody was signed in.")
def sign_out(response: Response, visitor: AccessRequest | None = Depends(current_visitor)):
    """Ends the session on the server and removes the cookie. The reply is always `{"status": "none"}`."""
    if visitor:
        service.store.update(visitor.id, session_hash="")
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"status": "none"}


@router.get("/decide", summary="Show the owner the confirmation page", response_class=HTMLResponse,
            responses={200: {**A_PAGE, "description": "A page with one button, or the decision made."},
                       400: {**A_PAGE, "description": "The link was not issued by this site."}})
def show_decision_page(
        token: str = Query(description="The signed token from the link in the owner's email."),
        decision: Literal["approve", "decline"] = Query(description="What the link proposes.")):
    """Opened from the owner's email, not called by the interface. Opening the link decides
    nothing: the page it shows carries the button that does, so a mail scanner that follows
    links cannot approve anyone.
    """
    request = service.request_for_decision(token)
    if request is None:
        page = pages.message_page("Link not valid", "This link was not issued by this site.")
        return HTMLResponse(page, 400)
    if request.status != "pending":
        return pages.result_page(request)
    return pages.confirm_page(request, token, decision)


@router.post("/decide", summary="Apply the owner's decision", response_class=HTMLResponse,
             responses={200: {**A_PAGE, "description": "A page saying what was decided."},
                        400: {**A_PAGE, "description": "The link is not valid."}})
async def apply_decision(
        token: str = Form(description="The signed token from the owner's email."),
        decision: Literal["approve", "decline"] = Form(description="The owner's choice.")):
    """Sent by the button on the confirmation page. Approving opens the visitor's access window
    and emails them. A second press changes nothing.
    """
    try:
        request, emailed = await run_in_threadpool(service.decide, token, decision == "approve")
    except service.AccessRefused as refusal:
        return HTMLResponse(pages.message_page("Link not valid", str(refusal)), 400)
    return pages.result_page(request, emailed)
