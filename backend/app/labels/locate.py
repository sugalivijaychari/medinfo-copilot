"""From a cited piece of text back to its place on the PDF page."""
from dataclasses import dataclass
from pathlib import Path

import pymupdf

from .model import Passage
from .text import SEARCH_FLAGS, SENTENCE_BOUNDARY, normalize

SHORTEST_SENTENCE_SEARCHED = 12  # characters; shorter fragments match all over the page
LONGEST_SEARCH_TEXT = 300
OPENING_WORDS_TRIED_WHEN_A_SENTENCE_IS_NOT_FOUND = 60  # characters


@dataclass(frozen=True)
class PageHighlight:
    page: int
    width: float
    height: float
    rectangles: list[list[float]]
    partial: bool  # some sentence of the quote was not found word for word


def citation_location(passage: Passage, start: int, end: int) -> tuple[int, list[list[float]]]:
    """The page a character range of a passage sits on, and its text blocks on that page."""
    touched = [span for span in passage.spans if span.start < end and span.end > start]
    if not touched:
        return passage.first_page, []
    page = touched[0].page
    return page, [list(span.rectangle) for span in touched if span.page == page]


def passage_rectangles(passage: Passage, page: int) -> list[list[float]]:
    return [list(span.rectangle) for span in passage.spans if span.page == page]


def _sentences(quote: str) -> list[str]:
    cleaned = normalize(quote)
    sentences = [part for part in SENTENCE_BOUNDARY.split(cleaned) if len(part) >= SHORTEST_SENTENCE_SEARCHED]
    return sentences or ([cleaned] if cleaned else [])


def find_quote(pdf_path: Path, page_number: int, quote: str) -> PageHighlight:
    """Rectangles (in PDF points) covering the quote on the page, sentence by sentence."""
    with pymupdf.open(pdf_path) as document:
        if not 1 <= page_number <= document.page_count:
            raise IndexError(f"page {page_number} is outside 1..{document.page_count}")
        page = document[page_number - 1]
        rectangles: list[list[float]] = []
        sentences_missed = 0
        for sentence in _sentences(quote):
            found = page.search_for(sentence[:LONGEST_SEARCH_TEXT], flags=SEARCH_FLAGS)
            if not found:
                # Thin spaces and line breaks defeat a long match; the opening words usually survive.
                opening = sentence[:OPENING_WORDS_TRIED_WHEN_A_SENTENCE_IS_NOT_FOUND]
                found = page.search_for(opening, flags=SEARCH_FLAGS)
                sentences_missed += 1
            rectangles.extend([[r.x0, r.y0, r.x1, r.y1] for r in found])
        return PageHighlight(page_number, page.rect.width, page.rect.height, rectangles,
                             partial=sentences_missed > 0)
