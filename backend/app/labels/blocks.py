"""Reading a label's text blocks and finding where the Full Prescribing Information starts.

Everything before that point (Highlights, table of contents) repeats the full text in summary
form, so it is left out of the index.
"""
import re
from dataclasses import dataclass

import pymupdf

from .headings import (BODY_MARKER, CONTENTS_MARKER, SECTION_NUMBER_ALONE, is_title_for,
                       join_split_headings, major_heading)
from .model import TextBlock
from .text import EXTRACTION_FLAGS, normalize

# Lines that are page furniture: FDA reference stamps, bare page numbers, "Page 3 of 40".
PAGE_FURNITURE = re.compile(r"^(Reference ID:\s*\d+|\d{1,3}|Page \d+ of \d+)$", re.IGNORECASE)
TEXT_BLOCK = 0  # PyMuPDF's block type for text (1 is an image)
POINTS_APART_ON_THE_SAME_LINE = 3  # two blocks whose tops differ by less than this share a line
BLOCKS_READ_FOR_NAMES_WITHOUT_STRUCTURE = 60
CHARACTERS_KEPT_FOR_NAME_DETECTION = 20000


@dataclass(frozen=True)
class LabelText:
    front_matter: str  # Highlights text, used to detect the product name and revision date
    body: list[TextBlock]
    structured: bool  # False when no PLR layout was found and the whole file is the body


def attach_stray_numbers(page_blocks: list[TextBlock]) -> list[TextBlock]:
    """Give a section number that sits in a block of its own back to its title.

    Some labels emit a heading's number and its title as two blocks on the same line of
    the page, with other text between them in the file. The number is joined to the block
    that starts on its line, which keeps that block's place in the reading order.
    """
    attached: dict[int, str] = {}  # index of the title block -> the number that goes before it
    strays: set[int] = set()
    for index, block in enumerate(page_blocks):
        if len(block.lines) != 1 or not SECTION_NUMBER_ALONE.match(block.lines[0]):
            continue
        number = block.lines[0]
        for other_index, other in enumerate(page_blocks):
            same_line = abs(other.rectangle[1] - block.rectangle[1]) <= POINTS_APART_ON_THE_SAME_LINE
            if other_index != index and same_line and is_title_for(number, other.lines[0]):
                attached[other_index] = number
                strays.add(index)
                break
    joined = []
    for index, block in enumerate(page_blocks):
        if index in strays:
            continue
        if index in attached:
            first_line = f"{attached[index]} {block.lines[0]}"
            block = TextBlock(block.page, block.rectangle, [first_line, *block.lines[1:]])
        joined.append(block)
    return joined


def read_text_blocks(document: pymupdf.Document) -> list[TextBlock]:
    """Every text block of the PDF in reading order, cleaned of page furniture."""
    blocks: list[TextBlock] = []
    for page_index, page in enumerate(document):
        page_blocks: list[TextBlock] = []
        for x0, y0, x1, y1, text, _number, block_type in page.get_text("blocks", flags=EXTRACTION_FLAGS):
            if block_type != TEXT_BLOCK:
                continue
            lines = join_split_headings([normalize(line) for line in text.splitlines()])
            lines = [line for line in lines if line]
            if lines:
                page_blocks.append(TextBlock(page_index + 1, (x0, y0, x1, y1), lines))
        for block in attach_stray_numbers(page_blocks):
            lines = [line for line in block.lines if not PAGE_FURNITURE.match(line)]
            if lines:
                blocks.append(TextBlock(block.page, block.rectangle, lines))
    return blocks


def _is_first_section_heading(line: str) -> bool:
    return line.startswith("1 ") and major_heading(line, 0) is not None


def find_body_start(blocks: list[TextBlock]) -> int | None:
    """Index of the block that opens the Full Prescribing Information, or None.

    Normally that is the line "FULL PRESCRIBING INFORMATION". Without it, the table of
    contents lists "1 INDICATIONS AND USAGE" once and the body repeats it, so the last
    occurrence is the body.
    """
    first_section_blocks: list[int] = []
    for index, block in enumerate(blocks):
        for line in block.lines:
            if line.upper() == BODY_MARKER:
                return index
            if _is_first_section_heading(line):
                first_section_blocks.append(index)
    has_contents = any(line.upper().startswith(CONTENTS_MARKER) for block in blocks for line in block.lines)
    if len(first_section_blocks) >= 2 or (first_section_blocks and not has_contents):
        return first_section_blocks[-1]
    return None


def _without_contents_above_start(blocks: list[TextBlock], start: int) -> list[TextBlock]:
    """The body blocks, minus a table-of-contents box printed above the start marker.

    The contents often continue at the top of the page where the body begins, and the PDF
    emits that box after the body text, so position on the page is the only reliable test.
    """
    opening = blocks[start]
    top_of_body = opening.rectangle[1]
    return [block for block in blocks[start:]
            if block.page != opening.page or block.rectangle[3] > top_of_body + 1]


def split_front_matter(blocks: list[TextBlock]) -> LabelText:
    """Separate the Highlights and contents from the body that gets indexed."""
    start = find_body_start(blocks)
    front_blocks = blocks[:start] if start is not None else blocks[:BLOCKS_READ_FOR_NAMES_WITHOUT_STRUCTURE]
    front_matter = " ".join(line for block in front_blocks for line in block.lines)
    front_matter = front_matter[:CHARACTERS_KEPT_FOR_NAME_DETECTION]
    if start is None:
        return LabelText(front_matter, blocks, structured=False)
    return LabelText(front_matter, _without_contents_above_start(blocks, start), structured=True)
