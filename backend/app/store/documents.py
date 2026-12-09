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


def _passage_from_row(row: Any, brand: str, generic: str) -> Passage:
    spans = [BlockSpan(start, end, page, (x0, y0, x1, y1))
             for start, end, page, x0, y0, x1, y1 in json.loads(row["spans"])]
    return Passage(
        chunk_id=row["id"], document_id=row["doc_id"], brand=brand, generic=generic,
        section_number=row["section_no"], section_title=row["section_title"],
        first_page=row["page_start"], last_page=row["page_end"], text=row["text"], spans=spans,
    )


def all_passages() -> list[tuple[Passage, bytes | None]]:
    """Every stored passage with its embedding, in label order.

    The passages and their labels are read apart and matched here. On Aurora DSQL, with 11 labels,
    the same read written as one sorted join stalled past 300 seconds, the most one transaction
    may last, although the database ran it in 13 ms. The two plain reads take about 2 seconds.
    """
    with connect() as connection:
        names = {row["id"]: (row["brand"], row["generic"])
                 for row in connection.execute("SELECT id, brand, generic FROM documents").fetchall()}
        rows = connection.execute("SELECT * FROM chunks ORDER BY doc_id, ordinal").fetchall()
    return [(_passage_from_row(row, *names[row["doc_id"]]), row["embedding"])
            for row in rows if row["doc_id"] in names]


def get_passage(chunk_id: int) -> Passage | None:
    with connect() as connection:
        row = connection.execute(
            "SELECT c.*, d.brand, d.generic FROM chunks c JOIN documents d ON d.id = c.doc_id"
            " WHERE c.id = ?", (chunk_id,)).fetchone()
    return _passage_from_row(row, row["brand"], row["generic"]) if row else None


def set_embeddings(embedding_by_chunk_id: dict[int, bytes]) -> None:
    with connect() as connection:
        connection.executemany(
            "UPDATE chunks SET embedding = ? WHERE id = ?",
            [(embedding, chunk_id) for chunk_id, embedding in embedding_by_chunk_id.items()],
        )
