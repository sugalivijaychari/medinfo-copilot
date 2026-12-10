"""The audit trail: one row per chat turn."""
import json
from typing import Any

from .connection import JSON_COLUMNS, connect, row_as_dict, timestamp

ENTRY_COLUMNS = ["conversation_id", "audience", "question", "triage", "retrieved", "answer", "citations",
                 "case_ids", "model", "stop_reason", "latency_ms", "input_tokens", "output_tokens"]
COUNTED_COLUMNS = "ts, triage, citations, stop_reason, latency_ms, input_tokens, output_tokens"


def add_entry(entry: dict[str, Any]) -> int:
    """Record a turn and return the entry's number."""
    values = [json.dumps(entry[column]) if column in JSON_COLUMNS else entry[column]
              for column in ENTRY_COLUMNS]
    placeholders = ", ".join("?" * len(ENTRY_COLUMNS))
    with connect() as connection:
        cursor = connection.execute(
            f"INSERT INTO audit (ts, {', '.join(ENTRY_COLUMNS)}) VALUES (?, {placeholders}) RETURNING id",
            [timestamp(), *values],
        )
        return int(cursor.fetchone()[0])


def list_entries(limit: int = 100, conversation_prefix: str = "") -> list[dict[str, Any]]:
    """The newest entries of conversations whose id starts with the prefix; all if it is empty."""
    with connect() as connection:
        rows = connection.execute(
            "SELECT * FROM audit WHERE conversation_id LIKE ? ORDER BY id DESC LIMIT ?",
            (conversation_prefix + "%", limit)).fetchall()
    return [row_as_dict(row) for row in rows]


def list_for_counting(conversation_prefix: str = "") -> list[dict[str, Any]]:
    """Every entry, oldest first, without its long text columns: enough to count what happened."""
    with connect() as connection:
        rows = connection.execute(
            f"SELECT {COUNTED_COLUMNS} FROM audit WHERE conversation_id LIKE ? ORDER BY id",
            (conversation_prefix + "%",)).fetchall()
    return [row_as_dict(row) for row in rows]


def delete_entries(conversation_prefix: str = "") -> None:
    """Delete the entries of conversations whose id starts with the prefix; all of them if empty."""
    with connect() as connection:
        connection.execute("DELETE FROM audit WHERE conversation_id LIKE ?", (conversation_prefix + "%",))
