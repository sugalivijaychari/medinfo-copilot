"""The grounded answer: Claude writes from the retrieved passages and cites them.

Citations come from the API's Citations feature. Each one is the exact span of a passage that
supports a claim, so a citation cannot point at text that is not in the label.
"""
from dataclasses import dataclass
from typing import Any, AsyncIterator

from .. import config
from ..labels.model import Passage
from .claude import client
from .messages import document_block
from .prompts import ANSWER_SYSTEM

MAX_TOKENS = 64000
EARLIER_TURNS_SENT = 8


@dataclass(frozen=True)
class TextStarted:
    block: int  # Claude's answer arrives as numbered text blocks; citations attach to a block


@dataclass(frozen=True)
class TextAdded:
    block: int
    text: str


@dataclass(frozen=True)
class CitationAdded:
    block: int
    passage_index: int  # which of the passages sent with the question
    cited_text: str
    start: int  # character range within that passage's text
    end: int


@dataclass(frozen=True)
class AnswerFinished:
    stop_reason: str
    model: str
    input_tokens: int
    output_tokens: int


AnswerEvent = TextStarted | TextAdded | CitationAdded | AnswerFinished


def _earlier_turns(history: list[dict[str, str]]) -> list[dict[str, str]]:
    """Recent turns as plain text. The API requires the first one to be the user's."""
    turns = [{"role": turn["role"], "content": turn["content"]}
             for turn in history[-EARLIER_TURNS_SENT:] if turn["content"].strip()]
    while turns and turns[0]["role"] != "user":
        turns.pop(0)
    return turns


def _event_from(event: Any) -> AnswerEvent | None:
    if event.type == "content_block_start" and event.content_block.type == "text":
        return TextStarted(event.index)
    if event.type != "content_block_delta":
        return None
    if event.delta.type == "text_delta":
        return TextAdded(event.index, event.delta.text)
    if event.delta.type == "citations_delta" and event.delta.citation.type == "char_location":
        citation = event.delta.citation
        return CitationAdded(event.index, citation.document_index, citation.cited_text,
                             citation.start_char_index, citation.end_char_index)
    return None


def _finished(message: Any) -> AnswerFinished:
    usage = message.usage
    read_from_cache = (usage.cache_read_input_tokens or 0) + (usage.cache_creation_input_tokens or 0)
    return AnswerFinished(message.stop_reason or "", message.model,
                          (usage.input_tokens or 0) + read_from_cache, usage.output_tokens or 0)


async def stream_answer(message: str, history: list[dict[str, str]], passages: list[Passage],
                        note: str) -> AsyncIterator[AnswerEvent]:
    """Stream the answer to one question as events, ending with AnswerFinished."""
    question = [*[document_block(passage) for passage in passages], {"type": "text", "text": message}]
    async with client().messages.stream(
        model=config.MODEL,
        max_tokens=MAX_TOKENS,
        system=[
            {"type": "text", "text": ANSWER_SYSTEM, "cache_control": {"type": "ephemeral"}},
            {"type": "text", "text": note},  # this turn's flags, after the cached part
        ],
        messages=[*_earlier_turns(history), {"role": "user", "content": question}],
        output_config={"effort": config.ANSWER_EFFORT},
    ) as stream:
        async for event in stream:
            answer_event = _event_from(event)
            if answer_event:
                yield answer_event
        yield _finished(await stream.get_final_message())
