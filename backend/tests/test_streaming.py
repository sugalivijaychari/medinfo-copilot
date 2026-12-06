"""A stream waiting on something slow still sends a line now and then, and hides no failure."""
import asyncio

import pytest
from fastapi.testclient import TestClient

from app import pipeline
from app.api import streaming
from app.main import app
from test_access import approve, ask_and_verify, outbox  # noqa: F401  (outbox is a fixture)
from test_pipeline import scripted_claude  # noqa: F401  (a fixture)
from test_routing import triage
from test_upload import A_QUIET_STEP_SECONDS, KEEP_ALIVE_SECONDS_IN_TESTS, events_of

LONGER_THAN_THE_TEST_RUNS = 60  # seconds: a model call still going when the stream stops


def test_a_slow_model_call_still_sends_something(outbox, scripted_claude, monkeypatch):
    async def a_slow_triage(message, history, documents):
        await asyncio.sleep(A_QUIET_STEP_SECONDS)  # the model thinking before it classifies
        return triage(search_query=message)

    monkeypatch.setattr(pipeline, "triage_message", a_slow_triage)
    monkeypatch.setattr(streaming, "SECONDS_BETWEEN_KEEP_ALIVES", KEEP_ALIVE_SECONDS_IN_TESTS)
    visitor = TestClient(app)
    ask_and_verify(visitor, outbox, "patient.reader@example.test")
    approve(visitor, outbox)
    question = {"message": "What is the dose of Zentravia in severe renal impairment?"}
    reply = visitor.post("/api/chat", json=question)
    assert reply.text.index(streaming.KEEP_ALIVE) < reply.text.index("event: triage")
    names = [name for name, _data in events_of(reply)]
    assert names[:2] == ["status", "triage"] and "text" in names and "error" not in names
    assert names[-1] == "done"


def test_a_failure_behind_the_keep_alives_still_comes_out():
    async def a_step_then_a_failure():
        yield pipeline.server_sent_event("status", {"stage": "triage"})
        raise RuntimeError("the step broke")

    async def read_to_the_end():
        return [frame async for frame in streaming.kept_alive(a_step_then_a_failure())]

    with pytest.raises(RuntimeError, match="the step broke"):
        asyncio.run(read_to_the_end())


def test_a_stream_that_stops_early_stops_its_step():
    stopped = []

    async def a_step_still_waiting_on_the_model():
        try:
            yield pipeline.server_sent_event("status", {"stage": "triage"})
            await asyncio.sleep(LONGER_THAN_THE_TEST_RUNS)
        finally:
            stopped.append("the step")

    async def read_one_frame_then_leave():
        stream = streaming.kept_alive(a_step_still_waiting_on_the_model())
        await anext(stream)
        await stream.aclose()  # as when the browser goes away
        await asyncio.sleep(0)  # the reader's turn to stop
        return list(stopped)

    assert asyncio.run(read_one_frame_then_leave()) == ["the step"]
