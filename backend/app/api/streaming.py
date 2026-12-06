"""Event streams that are never quiet long enough to be cut off, and slow work streamed from a thread."""
import asyncio
from typing import Any, AsyncIterator, Callable

from ..pipeline import server_sent_event

# CloudFront, in front of the live site, drops a reply that has sent nothing for 60 seconds
# (`origin_read_timeout` in infra/cdn.tf). When a stream goes quiet for this long, a comment
# line is sent instead; readers of server-sent events skip comment lines.
SECONDS_BETWEEN_KEEP_ALIVES = 15
KEEP_ALIVE = ": still working\n\n"

Report = Callable[[str, dict[str, Any]], None]  # (event name, the JSON its data line carries)
Reported = tuple[str, dict[str, Any]] | None  # None marks the end of the work


async def kept_alive(frames: AsyncIterator[str]) -> AsyncIterator[str]:
    """The same frames, with a keep-alive in between whenever the next one is slow to come.

    One task reads every frame, so the code that makes them runs in a single task from start to
    end, as it would unwrapped. What that code raises comes out here, after its last frame.
    """
    ready: asyncio.Queue[str | None] = asyncio.Queue()

    async def read() -> None:
        try:
            async for frame in frames:
                ready.put_nowait(frame)
        finally:
            ready.put_nowait(None)

    reader = asyncio.create_task(read())
    try:
        while (frame := await _next_or_keep_alive(ready)) is not None:
            yield frame
        await reader  # raises what the frames raised
    finally:
        reader.cancel()  # a stream that stops early, as when the browser goes away, stops the reading


async def _next_or_keep_alive(ready: asyncio.Queue[str | None]) -> str | None:
    """The next frame, or a keep-alive if it is slow to come; None once the frames have ended."""
    try:
        return await asyncio.wait_for(ready.get(), SECONDS_BETWEEN_KEEP_ALIVES)
    except TimeoutError:
        return KEEP_ALIVE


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
    return kept_alive(_reported_events(reports))


async def _reported_events(reports: asyncio.Queue[Reported]) -> AsyncIterator[str]:
    """Each report as a server-sent event, until the work ends."""
    while (reported := await reports.get()) is not None:
        yield server_sent_event(*reported)
