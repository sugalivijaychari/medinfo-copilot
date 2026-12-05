"""Body text blocks in, section-aware chunks out.

A chunk never crosses a section, and it remembers which PDF block each of its characters
came from. That is what lets a citation's character range open the right page and rectangle.
"""
from .headings import BODY_MARKER, heading_at
from .model import BlockSpan, Chunk, Piece, Section, TextBlock
from .text import normalize, split_long_text

LONGEST_PARAGRAPH_REPEATED_AS_OVERLAP = 250  # characters
SMALLEST_CHUNK_KEPT_ON_ITS_OWN = 90  # characters; smaller ones join the chunk before them
ROOM_FOR_A_LONG_PARAGRAPH = 1.3  # a single paragraph may exceed the chunk size by this factor


def pieces_from_blocks(blocks: list[TextBlock], structured: bool) -> list[Piece]:
    """Walk the body in reading order, giving each paragraph the section it sits in."""
    pieces: list[Piece] = []
    section = Section()
    for block in blocks:
        paragraph: list[str] = []
        for line in block.lines:
            heading = heading_at(line, section) if structured else None
            if heading:
                pieces.extend(_piece(paragraph, block, section))
                paragraph = []
                section = heading.section
                if not heading.is_also_text:
                    continue
            if line.upper() != BODY_MARKER:
                paragraph.append(line)
        pieces.extend(_piece(paragraph, block, section))
    return pieces


def _piece(lines: list[str], block: TextBlock, section: Section) -> list[Piece]:
    text = normalize(" ".join(lines))
    return [Piece(text, block.page, block.rectangle, section)] if text else []


def _chunk_from(pieces: list[Piece]) -> Chunk:
    """Join pieces with newlines, recording the character span each one occupies."""
    text = ""
    spans: list[BlockSpan] = []
    for piece in pieces:
        if text:
            text += "\n"
        spans.append(BlockSpan(len(text), len(text) + len(piece.text), piece.page, piece.rectangle))
        text += piece.text
    section = pieces[0].section
    pages = [piece.page for piece in pieces]
    return Chunk(section.number, section.title, min(pages), max(pages), text, spans)


def _paragraphs(pieces: list[Piece], limit: int) -> list[Piece]:
    """The pieces, with any paragraph too long for one chunk split at sentence boundaries."""
    longest = int(limit * ROOM_FOR_A_LONG_PARAGRAPH)
    return [Piece(part, piece.page, piece.rectangle, piece.section)
            for piece in pieces for part in split_long_text(piece.text, longest)]


def _group_into_chunks(pieces: list[Piece], limit: int) -> list[Chunk]:
    chunks: list[Chunk] = []
    current: list[Piece] = []
    for piece in _paragraphs(pieces, limit):
        size = sum(len(held.text) + 1 for held in current)
        new_section = bool(current) and current[0].section.number != piece.section.number
        if current and (new_section or size + len(piece.text) > limit):
            chunks.append(_chunk_from(current))
            last = current[-1]
            # Repeat a short closing paragraph at the start of the next chunk of the same section.
            repeat = not new_section and len(last.text) <= LONGEST_PARAGRAPH_REPEATED_AS_OVERLAP
            current = [last] if repeat else []
        current.append(piece)
    if current:
        chunks.append(_chunk_from(current))
    return chunks


def _merge(earlier: Chunk, later: Chunk) -> Chunk:
    offset = len(earlier.text) + 1
    moved = [BlockSpan(span.start + offset, span.end + offset, span.page, span.rectangle)
             for span in later.spans]
    return Chunk(earlier.section_number, earlier.section_title, earlier.first_page,
                 max(earlier.last_page, later.last_page), f"{earlier.text}\n{later.text}",
                 earlier.spans + moved)


def build_chunks(pieces: list[Piece], limit: int) -> list[Chunk]:
    """Chunks of about `limit` characters; a stray caption or table cell joins its neighbour."""
    merged: list[Chunk] = []
    for chunk in _group_into_chunks(pieces, limit):
        previous = merged[-1] if merged else None
        is_tiny = len(chunk.text) < SMALLEST_CHUNK_KEPT_ON_ITS_OWN
        if previous and is_tiny and previous.section_number == chunk.section_number:
            merged[-1] = _merge(previous, chunk)
        else:
            merged.append(chunk)
    return merged
