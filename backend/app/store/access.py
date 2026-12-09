"""Stored access requests."""
import uuid
from datetime import datetime
from typing import Any

from ..access.model import AccessRequest, now
from .connection import connect, retried_on_conflict


def _time(text: str | None) -> datetime | None:
    return datetime.fromisoformat(text) if text else None


def _from_row(row: Any) -> AccessRequest:
    return AccessRequest(
        id=row["id"], first_name=row["first_name"], last_name=row["last_name"], email=row["email"],
        company=row["company"], status=row["status"], is_owner=bool(row["is_owner"]),
        created_at=datetime.fromisoformat(row["created_at"]),
        code_expires_at=_time(row["code_expires_at"]), code_attempts=row["code_attempts"],
        access_expires_at=_time(row["access_expires_at"]), questions_asked=row["questions_asked"],
    )


def add(first_name: str, last_name: str, email: str, company: str, code_hash: str,
        code_expires_at: datetime) -> AccessRequest:
    request_id = uuid.uuid4().hex
    with connect() as connection:
        connection.execute(
            "INSERT INTO access_requests (id, first_name, last_name, email, company, status,"
            " code_hash, code_expires_at, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
            (request_id, first_name, last_name, email, company, "unverified", code_hash,
             code_expires_at.isoformat(), now().isoformat()),
        )
    return get(request_id)  # type: ignore[return-value]


def get(request_id: str) -> AccessRequest | None:
    with connect() as connection:
        row = connection.execute("SELECT * FROM access_requests WHERE id = ?", (request_id,)).fetchone()
    return _from_row(row) if row else None


def code_hash(request_id: str) -> str:
    with connect() as connection:
        row = connection.execute("SELECT code_hash FROM access_requests WHERE id = ?",
                                 (request_id,)).fetchone()
    return row["code_hash"] if row else ""


def by_session(session_hash: str) -> AccessRequest | None:
    with connect() as connection:
        row = connection.execute("SELECT * FROM access_requests WHERE session_hash = ?",
                                 (session_hash,)).fetchone()
    return _from_row(row) if row else None


def count_since(since: datetime, email: str = "") -> int:
    """Requests made since a moment: by one email address, or by everyone when none is given."""
    query = "SELECT COUNT(*) FROM access_requests WHERE created_at >= ?"
    values: list[str] = [since.isoformat()]
    if email:
        query += " AND email = ?"
        values.append(email)
    with connect() as connection:
        return int(connection.execute(query, values).fetchone()[0])


@retried_on_conflict
def update(request_id: str, **changes: object) -> AccessRequest | None:
    """Set the named columns. Times may be given as datetimes."""
    assignments = ", ".join(f"{column} = ?" for column in changes)
    values = [value.isoformat() if isinstance(value, datetime) else value for value in changes.values()]
    with connect() as connection:
        connection.execute(f"UPDATE access_requests SET {assignments} WHERE id = ?", [*values, request_id])
    return get(request_id)


@retried_on_conflict
def add_wrong_attempt(request_id: str) -> None:
    with connect() as connection:
        connection.execute("UPDATE access_requests SET code_attempts = code_attempts + 1 WHERE id = ?",
                           (request_id,))


@retried_on_conflict
def count_question(request_id: str, allowed: int) -> bool:
    """Use one question if any are left. One statement, so two tabs cannot both take the last."""
    with connect() as connection:
        cursor = connection.execute(
            "UPDATE access_requests SET questions_asked = questions_asked + 1"
            " WHERE id = ? AND (is_owner = 1 OR questions_asked < ?)", (request_id, allowed))
        return cursor.rowcount == 1
