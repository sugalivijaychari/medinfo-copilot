"""Routes for the chat stream, the case queue and the audit trail."""
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from .. import pipeline
from ..store import audit, cases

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
async def chat(request: ChatRequest):
    history = [turn.model_dump() for turn in request.history]
    events = pipeline.run_chat(request.message.strip(), history, request.audience, request.conversation_id)
    # "X-Accel-Buffering: no" keeps a reverse proxy from holding the stream back.
    return StreamingResponse(events, media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/cases")
def list_cases():
    return cases.list_cases()


@router.patch("/cases/{case_id}")
def update_case(case_id: str, update: CaseUpdate):
    if not cases.get_case(case_id):
        raise HTTPException(404, "Unknown case.")
    return cases.update_case(case_id, update.status, update.reviewer_notes)


@router.get("/audit")
def list_audit(limit: int = 100):
    return audit.list_entries(min(max(limit, 1), MOST_AUDIT_ROWS))
