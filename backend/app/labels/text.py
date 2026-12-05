"""Text clean-up shared by label parsing and quote search."""
import re

import pymupdf

# PDFs often encode "fi", "ff" and friends as one glyph; spell them out so words are searchable.
LIGATURES = str.maketrans({"ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl"})

# How PyMuPDF should read a page: keep spacing, ignore text outside the visible page.
EXTRACTION_FLAGS = pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_MEDIABOX_CLIP
# The same when searching, and also match words hyphenated across a line break.
SEARCH_FLAGS = EXTRACTION_FLAGS | pymupdf.TEXT_DEHYPHENATE

ANY_WHITESPACE = re.compile(r"\s+")
# A sentence ends at ". ", "; " or ": " when the next word starts with a capital or a bracket.
SENTENCE_BOUNDARY = re.compile(r"(?<=[.;:])\s+(?=[A-Z(\[])")


def normalize(text: str) -> str:
    """Spell out ligatures and collapse every run of whitespace to one space.

    >>> normalize("e\\ufb00ective\\t dose\\n")
    'effective dose'
    """
    return ANY_WHITESPACE.sub(" ", text.translate(LIGATURES)).strip()


def split_long_text(text: str, limit: int) -> list[str]:
    """Split text longer than the limit at sentence boundaries, or by length where there are none."""
    if len(text) <= limit:
        return [text]
    grouped: list[str] = []
    current = ""
    for sentence in SENTENCE_BOUNDARY.split(text):
        if current and len(current) + len(sentence) + 1 > limit:
            grouped.append(current)
            current = sentence
        else:
            current = f"{current} {sentence}".strip()
    if current:
        grouped.append(current)
    # A "sentence" with no boundary at all (a table read as text) is cut by length.
    return [part[start:start + limit] for part in grouped for start in range(0, len(part), limit)]
