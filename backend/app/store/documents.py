"""Stored labels and their passages."""
import json
from typing import Any

from ..labels.model import BlockSpan, ParsedLabel, Passage
from .connection import connect, row_as_dict, timestamp


def list_documents() -> list[dict[str, Any]]:
    with connect() as connection:
        rows = connection.execute("SELECT * FROM documents ORDER BY lower(brand), id").fetchall()
    return [row_as_dict(row) for row in rows]


def library_version() -> tuple[int, str]:
    """Changes whenever a label is added, replaced or removed, so each running copy of the API can
    tell that its search index is out of date. One small query."""
    with connect() as connection:
        row = connection.execute(
            "SELECT COUNT(*) AS labels, COALESCE(MAX(uploaded_at), '') AS newest FROM documents").fetchone()
    return int(row["labels"]), str(row["newest"])


def get_document(document_id: str) -> dict[str, Any] | None:
    with connect() as connection:
        row = connection.execute("SELECT * FROM documents WHERE id = ?", (document_id,)).fetchone()
    return row_as_dict(row) if row else None


def delete_document(document_id: str) -> None:
    with connect() as connection:
        connection.execute("DELETE FROM chunks WHERE doc_id = ?", (document_id,))
        connection.execute("DELETE FROM documents WHERE id = ?", (document_id,))


def save_label(label: ParsedLabel) -> None:
    """Replace a label and all of its passages in one transaction."""
    with connect() as connection:
        connection.execute("DELETE FROM chunks WHERE doc_id = ?", (label.document_id,))
        connection.execute("DELETE FROM documents WHERE id = ?", (label.document_id,))
        connection.execute(
            "INSERT INTO documents (id, brand, generic, filename, pages, chunk_count, revised,"
            " structured, indications, uploaded_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
            (label.document_id, label.brand, label.generic, label.filename, label.pages,
             len(label.chunks), label.revised, int(label.structured), label.indications, timestamp()),
        )
        connection.executemany(
            "INSERT INTO chunks (doc_id, ordinal, section_no, section_title, page_start, page_end,"
            " text, spans, embedding) VALUES (?,?,?,?,?,?,?,?,?)",
            [(label.document_id, ordinal, chunk.section_number, chunk.section_title, chunk.first_page,
              chunk.last_page, chunk.text, _spans_as_json(chunk.spans), chunk.embedding)
             for ordinal, chunk in enumerate(label.chunks)],
        )


def _spans_as_json(spans: list[BlockSpan]) -> str:
    return json.dumps([[span.start, span.end, span.page, *span.rectangle] for span in spans])


def _passage_from_row(row: Any) -> Passage:
    spans = [BlockSpan(start, end, page, (x0, y0, x1, y1))
             for start, end, page, x0, y0, x1, y1 in json.loads(row["spans"])]
    return Passage(
        chunk_id=row["id"], document_id=row["doc_id"], brand=row["brand"], generic=row["generic"],
        section_number=row["section_no"], section_title=row["section_title"],
        first_page=row["page_start"], last_page=row["page_end"], text=row["text"], spans=spans,
    )


PASSAGE_QUERY = ("SELECT c.*, d.brand, d.generic FROM chunks c JOIN documents d ON d.id = c.doc_id")


def all_passages() -> list[tuple[Passage, bytes | None]]:
    """Every stored passage with its embedding, in label order."""
    with connect() as connection:
        rows = connection.execute(f"{PASSAGE_QUERY} ORDER BY c.doc_id, c.ordinal").fetchall()
    return [(_passage_from_row(row), row["embedding"]) for row in rows]


def get_passage(chunk_id: int) -> Passage | None:
    with connect() as connection:
        row = connection.execute(f"{PASSAGE_QUERY} WHERE c.id = ?", (chunk_id,)).fetchone()
    return _passage_from_row(row) if row else None


def set_embeddings(embedding_by_chunk_id: dict[int, bytes]) -> None:
    with connect() as connection:
        connection.executemany(
            "UPDATE chunks SET embedding = ? WHERE id = ?",
            [(embedding, chunk_id) for chunk_id, embedding in embedding_by_chunk_id.items()],
        )
