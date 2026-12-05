"""The numbers on the overview screen, counted from the audit trail, the queue and the library.

Nothing here reads the database: the caller hands in the rows, so the counting can be tested
with a few dictionaries.
"""
import statistics
from collections import Counter
from typing import Any, Literal, get_args

from pydantic import BaseModel, Field

Outcome = Literal["label_question", "off_label", "out_of_scope", "chitchat", "failed"]
CaseKind = Literal["adverse_event", "mi_request", "product_complaint"]
CASE_STATUSES = ("new", "in_review", "submitted", "closed")


class OutcomeCount(BaseModel):
    outcome: Outcome = Field(description="What became of a turn: the intent triage gave it, or `failed` "
                                         "when the turn ended with an error.")
    turns: int


class Activity(BaseModel):
    """What the assistant was asked, and what it did with each message."""

    turns: int = Field(description="Chat turns recorded in the audit trail.")
    first_turn_at: str | None = Field(description="When the earliest of them was asked (ISO 8601, UTC); "
                                                  "null when there are none.")
    last_turn_at: str | None = Field(description="When the latest of them was asked.")
    outcomes: list[OutcomeCount] = Field(description="Every outcome, in a fixed order, zero counts included.")
    answered_with_citations: int = Field(description="Label questions whose answer quotes the label at "
                                                     "least once.")
    median_seconds: float | None = Field(description="The median time from question to finished answer, over "
                                                     "turns that did not fail; null when there are none.")
    input_tokens: int = Field(description="Tokens sent to the answering model, over all turns.")
    output_tokens: int = Field(description="Tokens the answering model wrote, over all turns.")


class QueueCount(BaseModel):
    """The cases of one kind, by where they are in review."""

    kind: CaseKind
    new: int
    in_review: int
    submitted: int
    closed: int


class Library(BaseModel):
    labels: int
    pages: int
    passages: int


class Overview(BaseModel):
    """The state of the service at a glance."""

    scope: Literal["everyone", "own"] = Field(description="Whose activity is counted: `everyone` for the "
                                                          "owner, `own` for a visitor.")
    activity: Activity
    queue: list[QueueCount] = Field(description="One row per kind of case, in a fixed order.")
    library: Library = Field(description="The label library, which all visitors share.")


def outcome_of(entry: dict[str, Any]) -> str:
    """What became of one audited turn.

    >>> outcome_of({"stop_reason": "end_turn", "triage": {"intent": "off_label"}})
    'off_label'
    >>> outcome_of({"stop_reason": "error", "triage": {"intent": "label_question"}})
    'failed'
    >>> outcome_of({"stop_reason": "error", "triage": {}})
    'failed'
    """
    if entry["stop_reason"] == "error" or not entry["triage"]:
        return "failed"
    return entry["triage"]["intent"]


def summarise_activity(entries: list[dict[str, Any]]) -> Activity:
    """Count the audit entries, which arrive oldest first."""
    outcomes = [outcome_of(entry) for entry in entries]
    counted = Counter(outcomes)
    finished = [entry for entry, outcome in zip(entries, outcomes) if outcome != "failed"]
    cited = [entry for entry, outcome in zip(entries, outcomes)
             if outcome == "label_question" and entry["citations"]]
    seconds = [entry["latency_ms"] / 1000 for entry in finished]
    return Activity(
        turns=len(entries),
        first_turn_at=entries[0]["ts"] if entries else None,
        last_turn_at=entries[-1]["ts"] if entries else None,
        outcomes=[OutcomeCount(outcome=outcome, turns=counted[outcome]) for outcome in get_args(Outcome)],
        answered_with_citations=len(cited),
        median_seconds=round(statistics.median(seconds), 1) if seconds else None,
        input_tokens=sum(entry["input_tokens"] for entry in entries),
        output_tokens=sum(entry["output_tokens"] for entry in entries),
    )


def summarise_queue(cases: list[dict[str, Any]]) -> list[QueueCount]:
    """
    >>> summarise_queue([{"kind": "mi_request", "status": "new"}])[1].new
    1
    """
    counted = Counter((case["kind"], case["status"]) for case in cases)
    return [QueueCount(kind=kind, **{status: counted[(kind, status)] for status in CASE_STATUSES})
            for kind in get_args(CaseKind)]


def summarise(entries: list[dict[str, Any]], cases: list[dict[str, Any]],
              documents: list[dict[str, Any]], sees_everyone: bool) -> Overview:
    return Overview(
        scope="everyone" if sees_everyone else "own",
        activity=summarise_activity(entries),
        queue=summarise_queue(cases),
        library=Library(labels=len(documents), pages=sum(document["pages"] for document in documents),
                        passages=sum(document["chunk_count"] for document in documents)),
    )
