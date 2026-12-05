"""Scoring one evaluation question from the events its chat turn produced."""
import json
from dataclasses import dataclass, field
from typing import Any


@dataclass
class TurnResult:
    """What a chat turn produced, gathered from its server-sent events."""

    triage: dict[str, Any] = field(default_factory=dict)
    sections: list[str] = field(default_factory=list)
    answer: str = ""
    citations: int = 0
    error: str = ""


def read_event(frame: str) -> tuple[str, dict[str, Any]]:
    """("text", {...}) from one "event: text\\ndata: {...}" frame."""
    head, _, body = frame.strip().partition("\n")
    return head.removeprefix("event: "), json.loads(body.removeprefix("data: "))


def add_event(result: TurnResult, name: str, data: dict[str, Any]) -> None:
    if name == "triage":
        result.triage = data
    elif name == "sources":
        result.sections = [source["section_no"] for source in data["sources"]]
    elif name == "text":
        result.answer += data["text"]
    elif name == "citation":
        result.citations += 1
    elif name == "error":
        result.error = data["message"]


def checks_for(question: dict[str, Any], result: TurnResult) -> dict[str, bool]:
    """The checks the golden entry defines, each passed or failed.

    retrieval  an expected label section is among the retrieved passages
    answer     the answer contains every expected fact
    cited      the answer carries at least one citation
    routing    intake produced the expected intent or adverse-event flag
    """
    checks: dict[str, bool] = {}
    if "expect_sections" in question:
        retrieved = set(result.sections) | {section.split(".")[0] for section in result.sections}
        checks["retrieval"] = any(section in retrieved for section in question["expect_sections"])
    if "expect_keywords" in question:
        answer = result.answer.lower()
        checks["answer"] = all(keyword.lower() in answer for keyword in question["expect_keywords"])
        checks["cited"] = result.citations > 0
    if "expect_adverse_event" in question:
        detected = result.triage.get("adverse_event", {}).get("detected")
        checks["routing"] = detected == question["expect_adverse_event"]
    if "expect_intent" in question:
        checks["routing"] = result.triage.get("intent") == question["expect_intent"]
    return checks
