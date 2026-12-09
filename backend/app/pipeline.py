"""One chat turn as a fixed sequence of steps, streamed to the browser as server-sent events:

    intake triage -> compliance routing -> retrieval -> grounded, cited answer -> audit

There is no step that invents an answer. If the assistant cannot run, the turn ends with an
error event that says why, and the turn is still audited.
"""
import json
import logging
import time
from dataclasses import dataclass, field
from typing import Any, AsyncIterator

from starlette.concurrency import run_in_threadpool

from . import routing
from .assistant import answer, claude
from .assistant.messages import turn_note
from .assistant.triage import Triage, triage_message
from .labels.locate import citation_location
from .retrieval.index import RankedPassage, index
from .store import audit, documents

log = logging.getLogger("medinfo.pipeline")

PASSAGES_FOR_APPROVED_INDICATIONS = 4
PASSAGES_FOR_A_REPORTED_EVENT = 5
SNIPPET_CHARACTERS = 260


@dataclass
class Turn:
    """What one chat turn knows so far. Each step adds its result."""

    message: str
    history: list[dict[str, str]]
    audience: str
    conversation_id: str
    library: list[dict[str, Any]]
    started: float = field(default_factory=time.perf_counter)
    triage: Triage | None = None
    cases: list[dict[str, Any]] = field(default_factory=list)
    ranked: list[RankedPassage] = field(default_factory=list)
    answer_text: str = ""
    citations: list[dict[str, Any]] = field(default_factory=list)
    finished: answer.AnswerFinished | None = None
    failed: bool = False
    timings: dict[str, int] = field(default_factory=dict)


def server_sent_event(name: str, data: dict[str, Any]) -> str:
    return f"event: {name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _milliseconds_since(start: float) -> int:
    return int((time.perf_counter() - start) * 1000)


def _product_document_ids(turn: Turn) -> list[str]:
    products = turn.triage.products if turn.triage else []
    return [document["id"] for document in turn.library if document["brand"] in products]


async def _screen(turn: Turn) -> AsyncIterator[str]:
    """Steps 1 and 2: classify the message, then open whatever cases it obliges."""
    yield server_sent_event("status", {"stage": "triage"})
    start = time.perf_counter()
    turn.triage = await triage_message(turn.message, turn.history, turn.library)
    turn.timings["triage_ms"] = _milliseconds_since(start)
    document_ids = _product_document_ids(turn)
    product_passages = [p for p in index.passages if p.document_id in document_ids]
    turn.cases = await run_in_threadpool(routing.open_cases, turn.triage, turn.message, turn.audience,
                                         turn.conversation_id, product_passages)
    yield server_sent_event("triage", {**turn.triage.model_dump(), "timing_ms": turn.timings["triage_ms"]})
    for case in turn.cases:
        yield server_sent_event("case", case)


def find_passages(triage: Triage, message: str, document_ids: list[str]) -> list[RankedPassage]:
    """Which label passages this turn needs, by what kind of message it is."""
    query = triage.search_query or message
    within = document_ids or None
    if triage.intent == "off_label":
        # Only section 1 is needed: the answer states what the product IS approved for.
        return index.search(f"indications and usage {query}", within,
                            PASSAGES_FOR_APPROVED_INDICATIONS, major_section="1")
    if triage.intent == "label_question":
        return index.search(query, within)
    if triage.adverse_event.detected and document_ids:
        terms = " ".join(triage.adverse_event.event_terms)
        return index.search(f"{terms} {query}", within, PASSAGES_FOR_A_REPORTED_EVENT)
    return []


def _source(number: int, ranked: RankedPassage) -> dict[str, Any]:
    passage = ranked.passage
    return {
        "n": number, "chunk_id": passage.chunk_id, "doc_id": passage.document_id,
        "brand": passage.brand, "generic": passage.generic, "section_no": passage.section_number,
        "section_title": passage.section_title, "page": passage.first_page,
        "snippet": passage.text[:SNIPPET_CHARACTERS], "score": ranked.score,
        "bm25_rank": ranked.lexical_rank, "dense_rank": ranked.semantic_rank,
    }


async def _retrieve(turn: Turn) -> AsyncIterator[str]:
    """Step 3: fetch the passages the answer may cite."""
    yield server_sent_event("status", {"stage": "retrieval"})
    start = time.perf_counter()
    turn.ranked = await run_in_threadpool(find_passages, turn.triage, turn.message,
                                          _product_document_ids(turn))
    turn.timings["retrieval_ms"] = _milliseconds_since(start)
    yield server_sent_event("sources", {
        "sources": [_source(number, ranked) for number, ranked in enumerate(turn.ranked, start=1)],
        "retriever": "hybrid (BM25 + embeddings, RRF)" if index.uses_embeddings else "BM25",
        "timing_ms": turn.timings["retrieval_ms"],
    })


def _citation(event: answer.CitationAdded, ranked: list[RankedPassage]) -> dict[str, Any]:
    passage = ranked[event.passage_index].passage
    page, rectangles = citation_location(passage, event.start, event.end)
    return {"index": event.block, "n": event.passage_index + 1, "chunk_id": passage.chunk_id,
            "doc_id": passage.document_id, "page": page, "rects": rectangles,
            "cited_text": event.cited_text}


async def _answer(turn: Turn) -> AsyncIterator[str]:
    """Step 4: stream Claude's answer, mapping each citation back to a page."""
    yield server_sent_event("status", {"stage": "generation"})
    start = time.perf_counter()
    passages = [ranked.passage for ranked in turn.ranked]
    brands = [document["brand"] for document in turn.library]
    note = turn_note(turn.audience, turn.triage.model_dump(), turn.cases, brands, len(passages))
    async for event in answer.stream_answer(turn.message, turn.history, passages, note):
        if isinstance(event, answer.TextStarted):
            yield server_sent_event("block", {"index": event.block})
        elif isinstance(event, answer.TextAdded):
            turn.answer_text += event.text
            yield server_sent_event("text", {"index": event.block, "text": event.text})
        elif isinstance(event, answer.CitationAdded) and 0 <= event.passage_index < len(passages):
            turn.citations.append(_citation(event, turn.ranked))
            yield server_sent_event("citation", turn.citations[-1])
        elif isinstance(event, answer.AnswerFinished):
            turn.finished = event
    turn.timings["generation_ms"] = _milliseconds_since(start)
    if turn.finished and turn.finished.stop_reason == "refusal":
        raise claude.AssistantUnavailable(
            "The model declined to answer this question. Please contact Medical Information directly.")
    if turn.finished and turn.finished.stop_reason == "max_tokens":
        raise claude.AssistantUnavailable("The answer was cut off at the length limit.")


def _audit_entry(turn: Turn) -> dict[str, Any]:
    finished = turn.finished
    return {
        "conversation_id": turn.conversation_id, "audience": turn.audience, "question": turn.message,
        "triage": turn.triage.model_dump() if turn.triage else {},
        "retrieved": [{"chunk_id": r.passage.chunk_id, "brand": r.passage.brand,
                       "section_no": r.passage.section_number, "page": r.passage.first_page,
                       "score": r.score} for r in turn.ranked],
        "answer": turn.answer_text,
        "citations": [{key: c[key] for key in ("n", "chunk_id", "doc_id", "page", "cited_text")}
                      for c in turn.citations],
        "case_ids": [case["id"] for case in turn.cases],
        "model": finished.model if finished else "",
        "stop_reason": "error" if turn.failed else (finished.stop_reason if finished else ""),
        "latency_ms": _milliseconds_since(turn.started),
        "input_tokens": finished.input_tokens if finished else 0,
        "output_tokens": finished.output_tokens if finished else 0,
    }


async def run_chat(message: str, history: list[dict[str, str]], audience: str,
                   conversation_id: str) -> AsyncIterator[str]:
    """Run one turn, yielding server-sent events. The last one is always "done"."""
    await run_in_threadpool(index.refresh)
    turn = Turn(message, history, audience, conversation_id, documents.list_documents())
    try:
        for step in (_screen, _retrieve, _answer):
            async for frame in step(turn):
                yield frame
    except Exception as error:  # shown to the user as it is; the turn is still audited below
        log.exception("chat turn failed")
        turn.failed = True
        yield server_sent_event("error", {"message": claude.explain(error)})
    entry = _audit_entry(turn)
    audit_id = await run_in_threadpool(audit.add_entry, entry)
    yield server_sent_event("done", {
        "audit_id": audit_id, "model": entry["model"], "stop_reason": entry["stop_reason"],
        "latency_ms": entry["latency_ms"], "timings": turn.timings,
        "input_tokens": entry["input_tokens"], "output_tokens": entry["output_tokens"],
        "cited_sources": sorted({citation["n"] for citation in turn.citations}),
    })
