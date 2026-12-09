"""Adding a label through the API: the file is sent, checked, then every step streams to the end."""
import hashlib
import json
import time

import numpy as np
import pymupdf
import pytest
from pydantic import TypeAdapter

from app import config, library
from app.api import streaming
from app.api.schemas.labels import AddingEvent
from app.labels.parse import DOCUMENT_ID_LENGTH, parse_label
from app.retrieval.embedder import PASSAGES_PER_BATCH
from app.retrieval.index import HybridIndex
from app.store import documents
from test_reference import owner  # noqa: F401  (a fixture)

KEEP_ALIVE_SECONDS_IN_TESTS = 0.02
A_QUIET_STEP_SECONDS = 0.3  # long enough for several keep-alives at the pace above


def send(client, data: bytes, filename: str):
    """The first two steps, as the browser takes them: start an upload, post the file where it says."""
    target = client.post("/api/documents/uploads").json()
    sent = client.post(target["url"], data=target["fields"],
                       files={"file": (filename, data, "application/pdf")})
    return target["upload_id"], sent


def upload(client, data: bytes, filename: str = "zentravia_copy.pdf"):
    """All three steps; the reply is the one that adds the label."""
    upload_id, sent = send(client, data, filename)
    assert sent.status_code == 200 and sent.json() == {"upload_id": upload_id}
    return client.post("/api/documents", json={"upload_id": upload_id, "filename": filename})


def events_of(reply) -> list[tuple[str, dict]]:
    """(name, data) for each event of a stream. Comment lines are skipped, as a browser skips them."""
    events = []
    for frame in reply.text.split("\n\n"):
        lines = [line for line in frame.split("\n") if line and not line.startswith(":")]
        if lines:
            name, data = lines
            events.append((name.removeprefix("event: "), json.loads(data.removeprefix("data: "))))
    return events


def is_described(name: str, data: dict) -> None:
    """Fail unless the reference describes this event, field for field."""
    event = TypeAdapter(AddingEvent).validate_python({"event": name, "data": data})
    assert event.data.model_dump() == data, f"`{name}` carries a field the reference does not describe"


def a_pdf_without_text() -> bytes:
    with pymupdf.open() as document:
        document.new_page()
        return document.tobytes()


@pytest.fixture
def another_label(sample_pdf):
    """The sample label with other metadata: the same text under another id. Removed afterwards."""
    with pymupdf.open(sample_pdf) as document:
        document.set_metadata({"title": "A second copy of the fictional sample label"})
        data = document.tobytes()
    yield data
    document_id = hashlib.sha256(data).hexdigest()[:DOCUMENT_ID_LENGTH]
    if documents.get_document(document_id):
        library.remove_label(document_id)


def embedding_in_two_batches(label, progress):
    """Stands in for the embedding model, which the tests never load: halfway, then done."""
    total = len(label.chunks)
    for done in (0, total // 2, total):
        progress(done, total)


def test_a_label_is_added_step_by_step(owner, another_label, monkeypatch):
    monkeypatch.setattr(library.index, "embed_chunks", embedding_in_two_batches)
    reply = upload(owner, another_label)
    assert reply.status_code == 200 and reply.headers["content-type"].startswith("text/event-stream")
    events = events_of(reply)
    steps = [(data["stage"], data["done"]) for name, data in events if name == "progress"]
    name, label = events[-1]
    total = label["chunk_count"]
    assert steps == [("reading", None), ("embedding", 0), ("embedding", total // 2), ("embedding", total),
                     ("indexing", None)]
    assert name == "label" and label["brand"] == "ZENTRAVIA" and label["structured"] is True
    assert documents.get_document(label["id"]) is not None
    for name, data in events:
        is_described(name, data)


class FixedVectors:
    """Stands in for the embedding model: the same small vector for every passage."""

    def passage_vectors(self, texts):
        for _text in texts:
            yield np.full(4, 0.5, dtype=np.float32)


def test_embedding_is_reported_after_every_batch(sample_pdf, monkeypatch):
    monkeypatch.setattr(config, "RETRIEVER", "hybrid")
    searcher = HybridIndex()
    searcher.embedder = FixedVectors()
    label = parse_label(sample_pdf, sample_pdf.name)
    heard = []
    searcher.embed_chunks(label, lambda done, total: heard.append((done, total)))
    total = len(label.chunks)
    batch_ends = range(PASSAGES_PER_BATCH, total, PASSAGES_PER_BATCH)
    assert heard == [(0, total), *[(done, total) for done in batch_ends], (total, total)]
    assert all(chunk.embedding for chunk in label.chunks)


def test_a_pdf_without_text_ends_the_stream_with_the_reason(owner):
    labels_before = len(documents.list_documents())
    events = events_of(upload(owner, a_pdf_without_text(), "scan.pdf"))
    assert [name for name, _data in events] == ["progress", "error"]
    assert events[-1][1]["message"].startswith("No extractable text found.")
    assert len(documents.list_documents()) == labels_before
    assert not list(config.PDF_DIRECTORY.glob("upload-*.pdf")), "the uploaded file was left behind"
    for name, data in events:
        is_described(name, data)


def test_size_and_type_are_refused_before_any_stream(owner, monkeypatch):
    not_a_pdf = upload(owner, b"plain text, not a PDF", "notes.pdf")
    assert not_a_pdf.status_code == 415 and not_a_pdf.json()["detail"] == "Only PDF files are supported."
    assert not list(config.PDF_DIRECTORY.glob("upload-*.pdf")), "the refused file was left behind"
    monkeypatch.setattr(config, "MAX_UPLOAD_MEGABYTES", 0)
    _upload_id, too_large = send(owner, a_pdf_without_text(), "big.pdf")
    assert too_large.status_code == 413


def test_a_label_needs_its_file_to_have_arrived(owner):
    never_sent = owner.post("/api/documents/uploads").json()["upload_id"]
    reply = owner.post("/api/documents", json={"upload_id": never_sent, "filename": "label.pdf"})
    assert reply.status_code == 404 and reply.json()["detail"] == "No file arrived for this upload."
    assert owner.post("/api/documents", json={"upload_id": "../labels/x"}).status_code == 422
    not_an_upload_id = f"/api/documents/uploads/{'g' * 32}"
    assert owner.post(not_an_upload_id, files={"file": ("x.pdf", b"%PDF")}).status_code == 404


def test_a_quiet_step_still_sends_something(owner, sample_document, monkeypatch):
    def a_slow_label(path, filename, brand, generic, progress):
        progress(library.Step("reading"))
        time.sleep(A_QUIET_STEP_SECONDS)
        return documents.get_document(sample_document["id"])

    monkeypatch.setattr(streaming, "SECONDS_BETWEEN_KEEP_ALIVES", KEEP_ALIVE_SECONDS_IN_TESTS)
    monkeypatch.setattr(library, "add_label", a_slow_label)
    reply = upload(owner, a_pdf_without_text())
    assert streaming.KEEP_ALIVE in reply.text
    assert [name for name, _data in events_of(reply)] == ["progress", "label"]
