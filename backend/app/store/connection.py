"""The database: a SQLite file on a laptop, Aurora DSQL on AWS. The stores use either the same way."""
import json
import logging
import random
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import wraps
from typing import Any, Callable, Iterator, TypeVar

from .. import config
from . import dsql, schema

log = logging.getLogger("medinfo.store")
Result = TypeVar("Result")

# Columns stored as JSON text and handed back as Python values.
JSON_COLUMNS = {"payload", "triage", "retrieved", "citations", "case_ids", "spans"}
# How often a change that collided with another is tried again, and the first pause in between.
ATTEMPTS_AFTER_A_CONFLICT = 4
FIRST_PAUSE_SECONDS = 0.01


def timestamp() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def in_format_style(sql: str) -> str:
    """The statement with psycopg's placeholders instead of SQLite's; a literal % is doubled.

    >>> in_format_style("SELECT * FROM t WHERE a = ? AND b LIKE '50%'")
    "SELECT * FROM t WHERE a = %s AND b LIKE '50%%'"
    """
    return sql.replace("%", "%%").replace("?", "%s")


class Statements:
    """The statements of one transaction, written with `?` placeholders for either database."""

    def __init__(self, connection: Any, uses_format_style: bool) -> None:
        self._connection = connection
        self._uses_format_style = uses_format_style

    def _written(self, sql: str) -> str:
        return in_format_style(sql) if self._uses_format_style else sql

    def execute(self, sql: str, values: Any = ()) -> Any:
        return self._connection.execute(self._written(sql), values)

    def executemany(self, sql: str, rows: list[Any]) -> None:
        if self._uses_format_style:
            with self._connection.cursor() as cursor:
                cursor.executemany(self._written(sql), rows)
        else:
            self._connection.executemany(sql, rows)


@contextmanager
def connect() -> Iterator[Statements]:
    """One transaction: committed when the block ends, rolled back when it raises."""
    if config.DSQL_ENDPOINT:
        with dsql.transaction() as connection:
            yield Statements(connection, uses_format_style=True)
        return
    connection = sqlite3.connect(config.DATABASE_PATH, timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        yield Statements(connection, uses_format_style=False)
        connection.commit()
    finally:
        connection.close()


def retried_on_conflict(change: Callable[..., Result]) -> Callable[..., Result]:
    """Run a change again when Aurora DSQL refuses it because another transaction changed the
    same rows first. DSQL checks for such collisions when a transaction commits, not with locks."""

    @wraps(change)
    def attempt(*arguments: Any, **keywords: Any) -> Result:
        for number in range(1, ATTEMPTS_AFTER_A_CONFLICT + 1):
            try:
                return change(*arguments, **keywords)
            except Exception as error:
                if number == ATTEMPTS_AFTER_A_CONFLICT or not _is_a_conflict(error):
                    raise
                log.info("%s collided with another change; trying again", change.__name__)
                time.sleep(FIRST_PAUSE_SECONDS * 2 ** number * random.uniform(1, 2))
        raise AssertionError("unreachable")

    return attempt


def _is_a_conflict(error: Exception) -> bool:
    if not config.DSQL_ENDPOINT:
        return False
    from aurora_dsql_psycopg import is_occ_error  # the connector knows DSQL's conflict codes

    return is_occ_error(error)


def create_tables() -> None:
    """Create any missing table in the SQLite file. On AWS the API's own database role cannot
    create tables: scripts/create_schema.py does it once, as the admin role."""
    if config.DSQL_ENDPOINT:
        return
    config.DATA_DIRECTORY.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(config.DATABASE_PATH, timeout=30)
    try:
        connection.executescript(schema.SQLITE_SCHEMA)
    finally:
        connection.close()


def row_as_dict(row: Any, without: tuple[str, ...] = ()) -> dict[str, Any]:
    """A row as a plain dictionary, with JSON columns decoded."""
    decoded: dict[str, Any] = {}
    for column in row.keys():
        if column in without:
            continue
        value = row[column]
        if column in JSON_COLUMNS and isinstance(value, str):
            value = json.loads(value)
        decoded[column] = value
    return decoded
