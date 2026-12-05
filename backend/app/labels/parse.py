"""A label PDF in, a ParsedLabel out: product names, revision date and section-aware chunks."""
import hashlib
import re
from pathlib import Path

import pymupdf

from .. import config
from .blocks import read_text_blocks, split_front_matter
from .chunks import build_chunks, pieces_from_blocks
from .model import Chunk, ParsedLabel
from .text import normalize

# Highlights always carry: "...needed to use ELIQUIS safely and effectively."
BRAND_IN_HIGHLIGHTS = re.compile(r"needed\s+to\s+use\s+(.{2,60}?)\s+safely\s+and\s+effectively", re.S | re.I)
TRADEMARK_SIGNS = re.compile(r"[®™*]")
# "Revised: 08/2026" at the end of the Highlights.
REVISION_DATE = re.compile(r"Revised:\s*(\d{1,2}/\d{4})")
# File names such as "pi_eliquis.pdf" start with a prefix that is not part of the name.
FILE_NAME_PREFIX = re.compile(r"^(pi|label|uspi)[_\- ]+", re.I)
DOCUMENT_ID_LENGTH = 12
INDICATIONS_CHARACTERS_KEPT = 4000


class UnreadablePdf(ValueError):
    """The PDF has no text layer to read."""


def _brand_from_file_name(filename: str) -> str:
    return FILE_NAME_PREFIX.sub("", Path(filename).stem).replace("_", " ").strip().upper()


def detect_names(front_matter: str, filename: str) -> tuple[str, str]:
    """(brand, generic) from the Highlights; the brand falls back to the file name.

    >>> detect_names("needed to use ELIQUIS safely and effectively. ELIQUIS® (apixaban) tablets", "x.pdf")
    ('ELIQUIS', 'apixaban')
    """
    match = BRAND_IN_HIGHLIGHTS.search(front_matter)
    if not match:
        return _brand_from_file_name(filename), ""
    brand = TRADEMARK_SIGNS.sub("", normalize(match.group(1))).strip()
    generic_after_brand = re.compile(re.escape(brand) + r"\s*[®™]?\s*\(([^)]{3,80})\)", re.I)
    generic = generic_after_brand.search(front_matter)
    return brand, normalize(generic.group(1)) if generic else ""


def _indications(chunks: list[Chunk]) -> str:
    """The text of section 1, which the triage step uses to recognise off-label questions."""
    text = "\n".join(chunk.text for chunk in chunks if chunk.section_number.split(".")[0] == "1")
    return text[:INDICATIONS_CHARACTERS_KEPT]


def parse_label(path: Path, filename: str, brand: str = "", generic: str = "") -> ParsedLabel:
    """Read a label PDF. A brand or generic name given by the caller wins over the detected one."""
    data = path.read_bytes()
    with pymupdf.open(stream=data, filetype="pdf") as document:
        pages = document.page_count
        label_text = split_front_matter(read_text_blocks(document))
    pieces = pieces_from_blocks(label_text.body, label_text.structured)
    if not pieces:
        raise UnreadablePdf("No extractable text found. Scanned PDFs need OCR before upload.")

    detected_brand, detected_generic = detect_names(label_text.front_matter, filename)
    revision = REVISION_DATE.search(label_text.front_matter)
    chunks = build_chunks(pieces, config.CHUNK_CHARACTERS)
    return ParsedLabel(
        document_id=hashlib.sha256(data).hexdigest()[:DOCUMENT_ID_LENGTH],
        brand=(brand or detected_brand).strip(),
        generic=(generic or detected_generic).strip(),
        filename=filename,
        pages=pages,
        revised=revision.group(1) if revision else "",
        structured=label_text.structured,
        indications=_indications(chunks),
        chunks=chunks,
    )
