"""The answer stream of `POST /api/chat`: one model per server-sent event, by event name.

On the wire each event is two lines of text and a blank line:

    event: text
    data: {"index": 0, "text": "The recommended"}

The models below pair each event name with the JSON its `data` line carries.
"""
from typing import Annotated, Literal

from pydantic import BaseModel, Field
from starlette.responses import StreamingResponse

from .cases import Case
from .chat import (BlockStarted, Citation, SourcesFound, StageStarted, TextAdded, TriageDone, TurnFailed,
                   TurnFinished)


class EventStream(StreamingResponse):
    """A response whose body is server-sent events."""

    media_type = "text/event-stream"


class StatusEvent(BaseModel):
    """A step of the turn has begun."""

    event: Literal["status"]
    data: StageStarted


class TriageEvent(BaseModel):
    """The message has been classified. Sent once, before any case or answer."""

    event: Literal["triage"]
    data: TriageDone


class CaseEvent(BaseModel):
    """Routing opened a case for a person to review. Sent once per case, possibly never."""

    event: Literal["case"]
    data: Case


class SourcesEvent(BaseModel):
    """The label passages the answer may cite."""

    event: Literal["sources"]
    data: SourcesFound


class BlockEvent(BaseModel):
    """A new block of answer text starts."""

    event: Literal["block"]
    data: BlockStarted


class TextEvent(BaseModel):
    """The next piece of the answer."""

    event: Literal["text"]
    data: TextAdded


class CitationEvent(BaseModel):
    """The label text a block of the answer rests on."""

    event: Literal["citation"]
    data: Citation


class ErrorEvent(BaseModel):
    """The turn could not be answered. `done` still follows, and the turn is still audited."""

    event: Literal["error"]
    data: TurnFailed


class DoneEvent(BaseModel):
    """Always the last event."""

    event: Literal["done"]
    data: TurnFinished


ChatEvent = Annotated[
    StatusEvent | TriageEvent | CaseEvent | SourcesEvent | BlockEvent | TextEvent | CitationEvent
    | ErrorEvent | DoneEvent,
    Field(discriminator="event"),
]
