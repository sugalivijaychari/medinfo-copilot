"""The connection to Aurora DSQL on AWS: signed in with the AWS role, kept open between requests."""
import threading
import time
from contextlib import contextmanager
from typing import Any, Callable, Iterator

from .. import config

# DSQL ends a connection after 60 minutes; opening a new one before then avoids a failed request.
SECONDS_BEFORE_RENEWING = 50 * 60
# Lambda freezes a copy of the function between requests, and the server may drop its connection
# meanwhile. After a pause this long, the connection is checked before it is used.
QUIET_SECONDS_BEFORE_CHECKING = 60


class Row(dict):
    """A row read by column name, or by position for a single value such as a count.

    >>> Row(total=3)["total"], Row(total=3)[0]
    (3, 3)
    """

    def __getitem__(self, key: str | int) -> Any:
        if isinstance(key, int):
            return list(self.values())[key]
        return super().__getitem__(key)


def _rows_as_dictionaries(cursor) -> Callable[[tuple], Row]:
    """psycopg's row factory: each row becomes a Row keyed by its column names."""
    names = [column.name for column in cursor.description or []]
    return lambda values: Row(zip(names, values))


class Link:
    """One connection for this process, opened on first use and renewed when it is old or dead.

    A copy of the function serves one request at a time, so one connection is enough. The lock
    keeps the threads of a single request from sharing a transaction.
    """

    def __init__(self) -> None:
        self._connection = None
        self._opened_at = 0.0
        self._used_at = 0.0
        self.lock = threading.RLock()

    def _open(self) -> None:
        import aurora_dsql_psycopg  # imported late: a laptop on SQLite never needs it

        if self._connection is not None and not self._connection.closed:
            self._connection.close()
        # prepare_threshold=None: plain statements only, never server-side prepared ones.
        self._connection = aurora_dsql_psycopg.connect(
            host=config.DSQL_ENDPOINT, user=config.DSQL_USER, row_factory=_rows_as_dictionaries,
            prepare_threshold=None)
        self._opened_at = time.monotonic()

    def _still_answers(self) -> bool:
        try:
            self._connection.execute("SELECT 1")
            self._connection.rollback()
            return True
        except Exception:  # any failure means the connection is gone; a new one is opened
            return False

    def connection(self):
        now = time.monotonic()
        if (self._connection is None or self._connection.closed
                or now - self._opened_at > SECONDS_BEFORE_RENEWING):
            self._open()
        elif now - self._used_at > QUIET_SECONDS_BEFORE_CHECKING and not self._still_answers():
            self._open()
        self._used_at = now
        return self._connection


_link = Link()


@contextmanager
def transaction() -> Iterator[Any]:
    """The psycopg connection for one transaction: committed when the block ends, rolled back
    when it raises."""
    with _link.lock:
        connection = _link.connection()
        try:
            yield connection
            connection.commit()
        except BaseException:
            if not connection.broken and not connection.closed:
                connection.rollback()
            raise
