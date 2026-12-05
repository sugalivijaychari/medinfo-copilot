"""The API reference: anyone can read it, it covers every route, and it matches what is sent."""
import pytest
from fastapi.testclient import TestClient
from pydantic import TypeAdapter

from app import config, pipeline, routing
from app.access import mail
from app.api import reference
from app.api.schemas.stream import ChatEvent
from app.assistant import answer
from app.main import app
from app.store import audit, cases
from test_access import ask_and_verify
from test_pipeline import run_turn, scripted_claude  # noqa: F401  (scripted_claude is a fixture)
from test_routing import NO_EVENT, triage

# The landing page's own routes. Everything else must refuse a browser with no access.
WORKS_WITHOUT_ACCESS = {"/api/access/me", "/api/access/request", "/api/access/verify",
                        "/api/access/sign-out", "/api/access/decide", "/api/health"}
NEEDS_THE_COOKIE = [{"SessionCookie": []}]
EVERY_ENTRY = 500
A_REPORTED_EVENT = NO_EVENT.model_copy(update={
    "detected": True, "suspect_product": "ZENTRAVIA", "event_description": "rash",
    "event_terms": ["rash"], "patient_identifiable": True, "reporter_identifiable": True})


def operations():
    """(path, method, operation) for everything the reference lists."""
    for path, methods in app.openapi()["paths"].items():
        for method, operation in methods.items():
            yield path, method, operation


@pytest.fixture(scope="module")
def owner(sample_document) -> TestClient:
    """A browser signed in as the owner, who sees everyone's cases and turns."""
    sent: list[tuple[str, str, str]] = []
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(mail, "send", lambda to, subject, text: sent.append((to, subject, text)))
        client = TestClient(app)
        ask_and_verify(client, sent, config.OWNER_EMAIL)
    return client


def test_anyone_can_read_the_reference_and_nothing_else_opens_without_access(sample_document):
    client = TestClient(app)
    assert "swagger-ui" in client.get(reference.REFERENCE_PATH).text
    assert client.get(reference.SCHEMA_PATH).json()["info"]["title"] == reference.TITLE
    for path, method, operation in operations():
        if path in WORKS_WITHOUT_ACCESS:
            continue
        assert operation["security"] == NEEDS_THE_COOKIE, f"{method} {path} is not marked as guarded"
        address = path.replace("{document_id}", "0" * 12).replace("{case_id}", "AE-20261206-0001")
        assert client.request(method, address).status_code == 401, f"{method} {path} answered a stranger"


def test_every_operation_says_what_it_does_and_what_it_answers():
    for path, method, operation in operations():
        where = f"{method} {path}"
        assert operation["summary"] and operation["description"] and operation["tags"], where
        assert operation["responses"]["200"]["description"] != "Successful Response", where
        assert list(operation["responses"]) == sorted(operation["responses"]), where


def is_described(name: str, data: dict) -> None:
    """Fail unless the reference describes this event, field for field."""
    event = TypeAdapter(ChatEvent).validate_python({"event": name, "data": data})
    assert event.data.model_dump() == data, f"`{name}` carries a field the reference does not describe"


def test_every_event_of_an_answered_turn_is_described(scripted_claude):
    events = run_turn("What is the dose of Zentravia in severe renal impairment?")
    assert {"status", "triage", "sources", "block", "text", "citation", "done"} <= set(events)
    for name, occurrences in events.items():
        for data in occurrences:
            is_described(name, data)


def test_every_event_of_a_routed_or_failed_turn_is_described(sample_document, monkeypatch):
    async def triage_with_every_obligation(message, history, library):
        return triage(intent="off_label", off_label_reason="not an approved use",
                      adverse_event=A_REPORTED_EVENT, product_quality_complaint=True)

    async def an_answer_that_fails(message, history, passages, note):
        raise answer.claude.AssistantUnavailable("The model could not be reached.")
        yield

    monkeypatch.setattr(pipeline, "triage_message", triage_with_every_obligation)
    monkeypatch.setattr(answer, "stream_answer", an_answer_that_fails)
    events = run_turn("My mother got a rash, the tablets were cracked, and can it treat migraine?")
    assert [case["kind"] for case in events["case"]] == ["adverse_event", "mi_request", "product_complaint"]
    assert events["error"] and events["done"][0]["stop_reason"] == "error"
    for name, occurrences in events.items():
        for data in occurrences:
            is_described(name, data)


def test_the_queue_and_the_audit_trail_are_sent_as_they_are_stored(owner, scripted_claude):
    routing.open_cases(triage(adverse_event=A_REPORTED_EVENT, intent="off_label"), "A report.", "patient",
                       "test", [])
    run_turn("What is the dose of Zentravia?")
    assert owner.get("/api/cases").json() == cases.list_cases()
    stored = [{**entry, "triage": entry["triage"] or None} for entry in audit.list_entries(EVERY_ENTRY)]
    assert owner.get(f"/api/audit?limit={EVERY_ENTRY}").json() == stored
