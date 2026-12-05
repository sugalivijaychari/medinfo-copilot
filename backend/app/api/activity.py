"""Routes for the chat stream, the case queue and the audit trail."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from .. import pipeline
from ..access import service
from ..access.model import AccessRequest
from ..store import audit, cases
from .guards import conversation_prefix, visitor_with_access

router = APIRouter(prefix="/api")
LONGEST_MESSAGE = 4000  # characters
MOST_AUDIT_ROWS = 500


class EarlierTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=LONGEST_MESSAGE)
    history: list[EarlierTurn] = []
    audience: Literal["hcp", "patient"] = "hcp"
    conversation_id: str = ""


class CaseUpdate(BaseModel):
    status: Literal["new", "in_review", "submitted", "closed"] | None = None
    reviewer_notes: str | None = None


@router.post("/chat")
async def chat(request: ChatRequest, visitor: AccessRequest = Depends(visitor_with_access)):
    try:
        service.use_question(visitor)
    except service.AccessRefused as refusal:
        raise HTTPException(429, str(refusal)) from refusal
    history = [turn.model_dump() for turn in request.history]
    # The visitor's id leads the conversation id, which is what keeps visitors' cases and
    # audit entries apart.
    conversation = f"{visitor.id}:{request.conversation_id}"
    events = pipeline.run_chat(request.message.strip(), history, request.audience, conversation)
    # "X-Accel-Buffering: no" keeps a reverse proxy from holding the stream back.
    return StreamingResponse(events, media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/cases")
def list_cases(visitor: AccessRequest = Depends(visitor_with_access)):
    return cases.list_cases(conversation_prefix(visitor))


@router.patch("/cases/{case_id}")
def update_case(case_id: str, update: CaseUpdate, visitor: AccessRequest = Depends(visitor_with_access)):
    case = cases.get_case(case_id)
    if not case or not case["conversation_id"].startswith(conversation_prefix(visitor)):
        raise HTTPException(404, "Unknown case.")
    return cases.update_case(case_id, update.status, update.reviewer_notes)


@router.get("/audit")
def list_audit(limit: int = 100, visitor: AccessRequest = Depends(visitor_with_access)):
    return audit.list_entries(min(max(limit, 1), MOST_AUDIT_ROWS), conversation_prefix(visitor))
