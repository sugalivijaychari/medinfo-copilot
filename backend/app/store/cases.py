"""The queue of items routed to people: adverse events, Medical Information requests, complaints."""
import json
from datetime import datetime, timezone
from typing import Any

from .connection import connect, retried_on_conflict, row_as_dict, timestamp

ID_PREFIX_BY_KIND = {"adverse_event": "AE", "mi_request": "MIR", "product_complaint": "PQC"}


@retried_on_conflict
def create_case(kind: str, product: str, audience: str, conversation_id: str,
                source_text: str, payload: dict[str, Any]) -> dict[str, Any]:
    """Open a case numbered within its kind, e.g. AE-20261205-0003."""
    day = datetime.now(timezone.utc).strftime("%Y%m%d")
    now = timestamp()
    with connect() as connection:
        earlier = connection.execute("SELECT COUNT(*) FROM cases WHERE kind = ?", (kind,)).fetchone()[0]
        case_id = f"{ID_PREFIX_BY_KIND[kind]}-{day}-{earlier + 1:04d}"
        connection.execute(
            "INSERT INTO cases (id, kind, status, created_at, updated_at, product, audience,"
            " conversation_id, source_text, payload) VALUES (?,?,?,?,?,?,?,?,?,?)",
            (case_id, kind, "new", now, now, product, audience, conversation_id, source_text,
             json.dumps(payload)),
        )
    return get_case(case_id)  # type: ignore[return-value]


def get_case(case_id: str) -> dict[str, Any] | None:
    with connect() as connection:
        row = connection.execute("SELECT * FROM cases WHERE id = ?", (case_id,)).fetchone()
    return row_as_dict(row) if row else None


def list_cases(conversation_prefix: str = "") -> list[dict[str, Any]]:
    """Cases of conversations whose id starts with the prefix; every case if it is empty."""
    with connect() as connection:
        rows = connection.execute(
            "SELECT * FROM cases WHERE conversation_id LIKE ? ORDER BY created_at DESC, id DESC",
            (conversation_prefix + "%",)).fetchall()
    return [row_as_dict(row) for row in rows]


@retried_on_conflict
def update_case(case_id: str, status: str | None, reviewer_notes: str | None) -> dict[str, Any] | None:
    """Change the status, the reviewer's notes, or both."""
    with connect() as connection:
        if status is not None:
            connection.execute("UPDATE cases SET status = ?, updated_at = ? WHERE id = ?",
                               (status, timestamp(), case_id))
        if reviewer_notes is not None:
            connection.execute("UPDATE cases SET reviewer_notes = ?, updated_at = ? WHERE id = ?",
                               (reviewer_notes, timestamp(), case_id))
    return get_case(case_id)


def delete_cases(conversation_prefix: str = "") -> None:
    """Delete the cases of conversations whose id starts with the prefix; all of them if empty."""
    with connect() as connection:
        connection.execute("DELETE FROM cases WHERE conversation_id LIKE ?", (conversation_prefix + "%",))
