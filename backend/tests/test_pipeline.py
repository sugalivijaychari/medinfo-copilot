"""The chat turn end to end, with a scripted stand-in where Claude would be called.

Tests must not spend money or depend on the network, so the two calls to Claude are replaced
here. Everything around them (routing, retrieval, citation mapping, audit) is the real code.
"""
import asyncio

import pytest

from app import pipeline
from app.assistant import answer
from app.evaluation.scoring import read_event
from app.store import audit
from test_routing import triage


def run_turn(message: str) -> dict[str, list[dict]]:
    async def collect():
        events: dict[str, list[dict]] = {}
        async for frame in pipeline.run_chat(message, [], "hcp", "test"):
            name, data = read_event(frame)
            events.setdefault(name, []).append(data)
        return events

    return asyncio.run(collect())


@pytest.fixture
def scripted_claude(monkeypatch, sample_document):
    """Triage returns a label question; the answer quotes the start of the first passage."""
    async def scripted_triage(message, history, documents):
        return triage(search_query=message)

    async def scripted_answer(message, history, passages, note):
        yield answer.TextStarted(0)
        yield answer.CitationAdded(0, 0, passages[0].text[:40], 0, 40)
        yield answer.TextAdded(0, "Scripted answer.")
        yield answer.AnswerFinished("end_turn", "scripted", 10, 5)

    monkeypatch.setattr(pipeline, "triage_message", scripted_triage)
    monkeypatch.setattr(answer, "stream_answer", scripted_answer)


def test_a_turn_retrieves_cites_and_is_audited(scripted_claude):
    events = run_turn("What is the dose of Zentravia in severe renal impairment?")
    sources = events["sources"][0]["sources"]
    assert "2.2" in [source["section_no"] for source in sources]
    citation = events["citation"][0]
    assert citation["n"] == 1 and citation["page"] == sources[0]["page"] and citation["rects"]
    done = events["done"][0]
    assert done["stop_reason"] == "end_turn" and done["cited_sources"] == [1]
    entry = audit.list_entries(1)[0]
    assert entry["id"] == done["audit_id"] and entry["answer"] == "Scripted answer."


def test_without_an_api_key_the_turn_fails_openly(sample_document):
    events = run_turn("What is the dose of Zentravia?")
    assert "No Anthropic API key is configured" in events["error"][0]["message"]
    assert "text" not in events and "sources" not in events
    assert events["done"][0]["stop_reason"] == "error"
    assert audit.list_entries(1)[0]["answer"] == ""
