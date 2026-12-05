"""Shapes of the audit trail: one entry per chat turn."""
from pydantic import BaseModel, Field

from .common import Timestamp
from .triage import TriageResult


class RetrievedPassage(BaseModel):
    """A passage the search returned for the turn, whether or not the answer quoted it."""

    chunk_id: int
    brand: str
    section_no: str
    page: int
    score: float


class RecordedCitation(BaseModel):
    """A quote the answer rested on."""

    n: int = Field(description="The number of the source among the retrieved passages, counted from 1.")
    chunk_id: int
    doc_id: str
    page: int
    cited_text: str = Field(description="The quote, word for word from the label.")


class AuditEntry(BaseModel):
    """Everything recorded about one chat turn. An entry is written once and never changed."""

    id: int
    ts: Timestamp
    conversation_id: str = Field(description="The conversation the turn belongs to, led by the visitor's id.")
    audience: str = Field(description="`hcp` or `patient`.")
    question: str = Field(description="The message, word for word.")
    triage: TriageResult | None = Field(  # type: ignore[valid-type]
        description="How the message was classified; null when the turn failed before triage finished.")
    retrieved: list[RetrievedPassage]
    answer: str = Field(description="The answer as it was shown; empty when the turn failed.")
    citations: list[RecordedCitation]
    case_ids: list[str] = Field(description="The cases this turn opened.", examples=[["AE-20261206-0003"]])
    model: str = Field(description="The model that wrote the answer; empty when none was reached.")
    stop_reason: str = Field(description="Why the answer ended: the model's own reason, or `error`.",
                             examples=["end_turn"])
    latency_ms: int
    input_tokens: int
    output_tokens: int
