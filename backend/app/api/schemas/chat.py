"""Shapes of a chat turn: the request, and the data each event of the answer stream carries."""
from typing import Literal

from pydantic import BaseModel, Field

from .triage import TriageResult

LONGEST_MESSAGE = 4000  # characters
Audience = Literal["hcp", "patient"]


class EarlierTurn(BaseModel):
    """One earlier message of the conversation, so a follow-up question can be understood."""

    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    """One message to the assistant."""

    message: str = Field(min_length=1, max_length=LONGEST_MESSAGE,
                         examples=["What does the label say about use in patients with renal impairment?"])
    history: list[EarlierTurn] = Field(default=[], description="The conversation so far, oldest first. The "
                                                               "server keeps no conversation of its own.")
    audience: Audience = Field(default="hcp", description="Who is asking: a healthcare professional or a "
                                                          "patient. It changes the wording of the answer, "
                                                          "never the facts.")
    conversation_id: str = Field(default="", description="Any text the client chooses to group the turns of "
                                                         "one conversation in the queue and the audit trail.",
                                 examples=["c-7f3a"])


class StageStarted(BaseModel):
    stage: Literal["triage", "retrieval", "generation"] = Field(description="The step that has just begun.")


class TriageDone(TriageResult):  # type: ignore[valid-type, misc]
    """The classification of the message, with how long it took."""

    timing_ms: int = Field(description="Milliseconds the triage call took.")


class Source(BaseModel):
    """One label passage handed to the answering model."""

    n: int = Field(description="The number shown on the citation chip, counted from 1.")
    chunk_id: int
    doc_id: str = Field(description="The label the passage belongs to.")
    brand: str
    generic: str
    section_no: str = Field(description="The label section, such as `2.1`; `BW` for the Boxed Warning.")
    section_title: str
    page: int = Field(description="The page the passage starts on, counted from 1.")
    snippet: str = Field(description="The opening characters of the passage.")
    score: float = Field(description="The fused rank score; higher is better.")
    bm25_rank: int | None = Field(description="Its place in the keyword ranking; null when it was not "
                                              "a candidate.")
    dense_rank: int | None = Field(description="Its place in the embedding ranking; null with keyword search "
                                               "alone or when it was not a candidate.")


class SourcesFound(BaseModel):
    sources: list[Source] = Field(description="Best first. Empty when the message needs no label passage.")
    retriever: str = Field(description="The search that ran, in words.")
    timing_ms: int = Field(description="Milliseconds the search took.")


class BlockStarted(BaseModel):
    index: int = Field(description="The position of a new block of answer text. A citation is attached "
                                   "to the block it supports.")


class TextAdded(BaseModel):
    index: int = Field(description="The block this text continues.")
    text: str = Field(description="The next piece of the answer.")


class Citation(BaseModel):
    """The exact label text one block of the answer rests on."""

    index: int = Field(description="The block of answer text this citation supports.")
    n: int = Field(description="The number of the source it quotes, as in `sources`.")
    chunk_id: int
    doc_id: str
    page: int = Field(description="The page the quoted text is on.")
    rects: list[list[float]] = Field(description="The text blocks holding the quote on that page, each "
                                                 "`[left, top, right, bottom]` in PDF points.")
    cited_text: str = Field(description="The quote, word for word from the label.")


class TurnFailed(BaseModel):
    message: str = Field(description="Why the turn could not be answered. Nothing stands in for the answer.",
                         examples=["No Anthropic API key is configured."])


class TurnFinished(BaseModel):
    """The last event of every turn, failed or not."""

    audit_id: int = Field(description="The number of this turn's entry in the audit trail.")
    model: str = Field(description="The model that wrote the answer; empty when none was reached.")
    stop_reason: str = Field(description="Why the answer ended: the model's own reason, or `error`.",
                             examples=["end_turn"])
    latency_ms: int = Field(description="Milliseconds from the request to this event.")
    timings: dict[str, int] = Field(description="Milliseconds per step that ran.",
                                    examples=[{"triage_ms": 900, "retrieval_ms": 40, "generation_ms": 5200}])
    input_tokens: int
    output_tokens: int
    cited_sources: list[int] = Field(description="The numbers of the sources the answer actually quoted.")
