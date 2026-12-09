"""The access flow through the real API: ask, verify the email, wait for the owner, use it."""
import hashlib
import re
from urllib.parse import urlencode

import pytest
from fastapi.testclient import TestClient

from app import config, pipeline
from app.access import mail, service
from app.main import app
from app.store import access as access_store

A_SIX_DIGIT_CODE = re.compile(r"\b(\d{6})\b")
A_DECISION_TOKEN = re.compile(r"token=([^&\s]+)&decision=approve")


@pytest.fixture
def outbox(monkeypatch, sample_document):
    """Every email the application sends during a test, as (to, subject, text)."""
    sent: list[tuple[str, str, str]] = []
    monkeypatch.setattr(mail, "send", lambda to, subject, text: sent.append((to, subject, text)))
    return sent


def ask_and_verify(client: TestClient, outbox: list, email: str) -> dict:
    """Send the form and the emailed code; returns the state the interface would see."""
    form = {"first_name": "Asha", "last_name": "Rao", "email": email, "company": "Example Pharma"}
    request_id = client.post("/api/access/request", json=form).json()["request_id"]
    code = A_SIX_DIGIT_CODE.search(outbox[-1][2]).group(1)
    return client.post("/api/access/verify", json={"request_id": request_id, "code": code}).json()


def approve(client: TestClient, outbox: list, decision: str = "approve") -> str:
    """Do what the owner does: open the emailed link, then press the button on the page."""
    token = A_DECISION_TOKEN.search(outbox[-1][2]).group(1)
    assert "this request</button>" in client.get(f"/api/access/decide?token={token}&decision={decision}").text
    return client.post("/api/access/decide", data={"token": token, "decision": decision}).text


def test_nothing_is_served_without_access(sample_document):
    client = TestClient(app)
    assert client.get("/api/access/me").json() == {"status": "none"}
    for path in ("/api/documents", "/api/cases", "/api/audit"):
        assert client.get(path).status_code == 401
    assert client.post("/api/chat", json={"message": "What is the dose?"}).status_code == 401


def test_a_visitor_waits_for_the_owner_then_gets_in(outbox):
    client = TestClient(app)
    state = ask_and_verify(client, outbox, "asha@example.test")
    assert state["status"] == "pending" and client.get("/api/documents").status_code == 403
    to, subject, text = outbox[-1]
    assert to == config.OWNER_EMAIL and "Asha Rao" in subject and "asha@example.test" in text

    assert "Access approved" in approve(client, outbox)
    assert outbox[-1][0] == "asha@example.test" and "access is open" in outbox[-1][1]
    state = client.get("/api/access/me").json()
    assert state["status"] == "approved" and state["questions_left"] == config.QUESTIONS_PER_ACCESS
    assert client.get("/api/documents").status_code == 200
    assert client.delete(f"/api/documents/{'0' * 12}").status_code == 403  # removing is the owner's


def test_opening_the_link_alone_decides_nothing(outbox):
    client = TestClient(app)
    ask_and_verify(client, outbox, "scanner@example.test")
    token = A_DECISION_TOKEN.search(outbox[-1][2]).group(1)
    client.get(f"/api/access/decide?token={token}&decision=approve")
    assert client.get("/api/access/me").json()["status"] == "pending"
    assert client.get("/api/access/decide?token=forged.signature&decision=approve").status_code == 400


def test_the_decision_page_sends_its_body_hash_for_cloudfront(outbox):
    client = TestClient(app)
    ask_and_verify(client, outbox, "hashed@example.test")
    token = A_DECISION_TOKEN.search(outbox[-1][2]).group(1)
    page = client.get(f"/api/access/decide?token={token}&decision=approve").text
    assert '"x-amz-content-sha256": hash' in page
    body = urlencode({"token": token, "decision": "approve"})  # what the page's script sends
    reply = client.post("/api/access/decide", content=body, headers={
        "Content-Type": "application/x-www-form-urlencoded",
        "x-amz-content-sha256": hashlib.sha256(body.encode()).hexdigest()})
    assert "Access approved" in reply.text


def test_a_declined_visitor_stays_out(outbox):
    client = TestClient(app)
    ask_and_verify(client, outbox, "declined@example.test")
    assert "Request declined" in approve(client, outbox, "decline")
    assert client.get("/api/access/me").json()["status"] == "declined"
    assert client.get("/api/documents").status_code == 403


def test_a_wrong_code_is_refused_and_attempts_run_out(outbox):
    client = TestClient(app)
    form = {"first_name": "A", "last_name": "B", "email": "typo@example.test", "company": "C"}
    request_id = client.post("/api/access/request", json=form).json()["request_id"]
    real_code = A_SIX_DIGIT_CODE.search(outbox[-1][2]).group(1)
    wrong_code = "000000" if real_code != "000000" else "111111"
    for _ in range(service.WRONG_CODES_ALLOWED):
        reply = client.post("/api/access/verify", json={"request_id": request_id, "code": wrong_code})
        assert reply.status_code == 400 and "not right" in reply.json()["detail"]
    locked = client.post("/api/access/verify", json={"request_id": request_id, "code": real_code})
    assert locked.status_code == 400 and "Too many wrong codes" in locked.json()["detail"]


def test_bad_forms_and_repeat_requests_are_refused(outbox):
    client = TestClient(app)
    form = {"first_name": "A", "last_name": "B", "email": "not-an-email", "company": "C"}
    assert client.post("/api/access/request", json=form).status_code == 400
    form["email"] = "repeat@example.test"
    replies = [client.post("/api/access/request", json=form).status_code
               for _ in range(service.REQUESTS_PER_EMAIL_PER_HOUR + 1)]
    assert replies == [200] * service.REQUESTS_PER_EMAIL_PER_HOUR + [400]


def test_the_owner_is_let_in_without_asking_anyone(outbox):
    client = TestClient(app)
    state = ask_and_verify(client, outbox, config.OWNER_EMAIL)
    assert state["status"] == "approved" and state["is_owner"] and state["questions_left"] is None
    assert len(outbox) == 1  # only the code; nobody is asked to approve the owner


def test_access_ends_when_the_window_closes_or_questions_run_out(outbox, monkeypatch):
    async def no_events(*_arguments):
        return
        yield

    monkeypatch.setattr(pipeline, "run_chat", no_events)
    monkeypatch.setattr(config, "QUESTIONS_PER_ACCESS", 2)
    client = TestClient(app)
    ask_and_verify(client, outbox, "limits@example.test")
    approve(client, outbox)
    statuses = [client.post("/api/chat", json={"message": "question"}).status_code for _ in range(3)]
    assert statuses == [200, 200, 429]

    visitor = access_store.by_session(service.secrets.keyed_hash(client.cookies["medinfo_session"]))
    access_store.update(visitor.id, access_expires_at=visitor.created_at)  # the window is now past
    assert client.get("/api/access/me").json()["status"] == "expired"
    assert client.get("/api/documents").status_code == 403


def test_visitors_see_only_their_own_cases(outbox):
    from app.store import cases

    first, second = TestClient(app), TestClient(app)
    for client, email in ((first, "one@example.test"), (second, "two@example.test")):
        ask_and_verify(client, outbox, email)
        approve(client, outbox)
    visitor = access_store.by_session(service.secrets.keyed_hash(first.cookies["medinfo_session"]))
    case = cases.create_case("mi_request", "ZENTRAVIA", "hcp", f"{visitor.id}:chat", "question",
                             {"question": "question", "reason": "not an approved use"})
    assert [record["id"] for record in first.get("/api/cases").json()] == [case["id"]]
    assert second.get("/api/cases").json() == []
    assert second.patch(f"/api/cases/{case['id']}", json={"status": "closed"}).status_code == 404


def refuse_to_send(to, subject, text):
    raise mail.MailNotSent("the email service refused the message")


def test_a_code_that_cannot_be_sent_is_reported_and_uses_no_attempt(outbox, monkeypatch):
    client = TestClient(app)
    form = {"first_name": "A", "last_name": "B", "email": "unsent@example.test", "company": "C"}
    monkeypatch.setattr(mail, "send", refuse_to_send)
    for _ in range(service.REQUESTS_PER_EMAIL_PER_HOUR + 2):
        reply = client.post("/api/access/request", json=form)
        assert reply.status_code == 503 and "could not send the email" in reply.json()["detail"]
    # None of those counted against the address, so a request goes through once mail works.
    monkeypatch.setattr(mail, "send", lambda to, subject, text: outbox.append((to, subject, text)))
    assert client.post("/api/access/request", json=form).status_code == 200


def test_if_the_owner_cannot_be_told_the_visitor_can_verify_again(outbox, monkeypatch):
    client = TestClient(app)
    form = {"first_name": "A", "last_name": "B", "email": "retry@example.test", "company": "C"}
    request_id = client.post("/api/access/request", json=form).json()["request_id"]
    code = A_SIX_DIGIT_CODE.search(outbox[-1][2]).group(1)
    monkeypatch.setattr(mail, "send", refuse_to_send)
    assert client.post("/api/access/verify", json={"request_id": request_id, "code": code}).status_code == 503
    assert client.get("/api/access/me").json() == {"status": "none"}  # not left waiting for nobody
    monkeypatch.setattr(mail, "send", lambda to, subject, text: outbox.append((to, subject, text)))
    again = client.post("/api/access/verify", json={"request_id": request_id, "code": code})
    assert again.status_code == 200 and again.json()["status"] == "pending"


def test_a_decision_stands_when_the_visitor_cannot_be_emailed(outbox, monkeypatch):
    client = TestClient(app)
    ask_and_verify(client, outbox, "unreachable@example.test")
    token = A_DECISION_TOKEN.search(outbox[-1][2]).group(1)
    monkeypatch.setattr(mail, "send", refuse_to_send)
    page = client.post("/api/access/decide", data={"token": token, "decision": "approve"}).text
    assert "Access approved" in page and "could not be sent" in page
    assert client.get("/api/access/me").json()["status"] == "approved"


def test_labels_are_downloaded_into_the_data_folder():
    import importlib.util

    script = config.BACKEND_DIRECTORY / "scripts" / "fetch_labels.py"
    specification = importlib.util.spec_from_file_location("fetch_labels", script)
    fetch_labels = importlib.util.module_from_spec(specification)
    specification.loader.exec_module(fetch_labels)
    # On the server the code's folder is read-only; only the data folder can be written.
    assert fetch_labels.DOWNLOAD_DIRECTORY == config.DATA_DIRECTORY / "labels"
