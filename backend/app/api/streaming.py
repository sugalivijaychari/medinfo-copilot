"""Slow work run in a thread while what it reports streams to the browser as it happens."""
import asyncio
from typing import Any, AsyncIterator, Callable

from ..pipeline import server_sent_event

# CloudFront, in front of the live site, drops a reply that has sent nothing for 60 seconds
# (`origin_read_timeout` in infra/cdn.tf). When the work goes quiet for this long, a comment
# line is sent instead; readers of server-sent events skip comment lines.
SECONDS_BETWEEN_KEEP_ALIVES = 15
KEEP_ALIVE = ": still working\n\n"

Report = Callable[[str, dict[str, Any]], None]  # (event name, the JSON its data line carries)
Reported = tuple[str, dict[str, Any]] | None  # None marks the end of the work


def stream_work(work: Callable[[Report], None]) -> AsyncIterator[str]:
    """Start `work(report)` in a thread now, and return the events it reports as they come.

    The work runs to its end even when nobody reads the events, so a browser that goes away
    cannot leave it half done. It reports its own failure as an event; the stream ends when the
    work returns.
    """
    loop = asyncio.get_running_loop()
    reports: asyncio.Queue[Reported] = asyncio.Queue()

    def report(name: str, data: dict[str, Any]) -> None:
        loop.call_soon_threadsafe(reports.put_nowait, (name, data))

    def run() -> None:
        try:
            work(report)
        finally:
            loop.call_soon_threadsafe(reports.put_nowait, None)

    loop.run_in_executor(None, run)
    return _as_events(reports)


async def _as_events(reports: asyncio.Queue[Reported]) -> AsyncIterator[str]:
    """Each report as a server-sent event, and a keep-alive whenever the work is quiet too long."""
    while True:
        try:
            reported = await asyncio.wait_for(reports.get(), SECONDS_BETWEEN_KEEP_ALIVES)
        except TimeoutError:
            yield KEEP_ALIVE
            continue
        if reported is None:
            return
        yield server_sent_event(*reported)
