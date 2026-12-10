"""Scoring one evaluation question from the events its chat turn produced."""
import json
import re
from dataclasses import dataclass, field
from typing import Any, Iterable

# A figure: digits, with thousands commas or a decimal point ("2,676", "1.5").
FIGURE = re.compile(r"\d+(?:[.,]\d+)*")
# Numbers the answer may write that no label holds: case ids the pipeline gives it, and the
# emergency number the instructions tell it to give.
CASE_ID = re.compile(r"\b[A-Z]{2,4}-\d{8}-\d{4}\b")
ALWAYS_ALLOWED = {"911"}


@dataclass
class TurnResult:
    """What a chat turn produced, gathered from its server-sent events."""

    triage: dict[str, Any] = field(default_factory=dict)
    sections: list[str] = field(default_factory=list)
    chunk_ids: list[int] = field(default_factory=list)
    answer: str = ""
    citations: int = 0
    error: str = ""


def _figures(text: str) -> list[str]:
    """Each figure in the text, with thousands commas removed so "2,676" matches "2676".

    >>> _figures("77 of 2,676 patients; 1.5 mg/dL; AE-20261210-0001")
    ['77', '2676', '1.5']
    """
    text = CASE_ID.sub(" ", text)
    return [re.sub(r",(?=\d{3}\b)", "", figure) for figure in FIGURE.findall(text)]


def unsourced_figures(answer: str, sources: Iterable[str]) -> list[str]:
    """Figures in the answer that no source text contains, in the order they appear.

    The sources are the label passages the answer was written from and the question itself.

    >>> unsourced_figures("At least 60 kg (about 132 pounds).", ["body weight less than or equal to 60 kg"])
    ['132']
    >>> unsourced_figures("77 out of 2,676. That is about 3 in 100.", ["epistaxis 77 (2.9) of 2676"])
    ['3', '100']
    >>> unsourced_figures("Call 911. Case AE-20261210-0001.", [])
    []
    """
    known = ALWAYS_ALLOWED | {figure for text in sources for figure in _figures(text)}
    unsourced: list[str] = []
    for figure in _figures(answer):
        if figure not in known and figure not in unsourced:
            unsourced.append(figure)
    return unsourced


def read_event(frame: str) -> tuple[str, dict[str, Any]]:
    """("text", {...}) from one "event: text\\ndata: {...}" frame."""
    head, _, body = frame.strip().partition("\n")
    return head.removeprefix("event: "), json.loads(body.removeprefix("data: "))


def add_event(result: TurnResult, name: str, data: dict[str, Any]) -> None:
    if name == "triage":
        result.triage = data
    elif name == "sources":
        result.sections = [source["section_no"] for source in data["sources"]]
        result.chunk_ids = [source["chunk_id"] for source in data["sources"]]
    elif name == "text":
        result.answer += data["text"]
    elif name == "citation":
        result.citations += 1
    elif name == "error":
        result.error = data["message"]


def checks_for(question: dict[str, Any], result: TurnResult,
               passage_texts: Iterable[str] = ()) -> dict[str, bool]:
    """The checks the golden entry defines, each passed or failed.

    retrieval  an expected label section is among the retrieved passages
    answer     the answer contains every expected fact
    cited      the answer carries at least one citation
    routing    intake produced the expected intent or adverse-event flag
    figures    every figure in the answer is in a retrieved passage or the question
    """
    checks: dict[str, bool] = {}
    if question.get("expect_label_figures"):
        sources = [*passage_texts, question["question"]]
        checks["figures"] = not unsourced_figures(result.answer, sources)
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
