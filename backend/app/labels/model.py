"""The shapes a label passes through on its way from PDF to searchable passages."""
from dataclasses import dataclass, field

Rectangle = tuple[float, float, float, float]  # x0, y0, x1, y1 in PDF points, origin top-left


@dataclass(frozen=True)
class TextBlock:
    """One block of text as PyMuPDF reads it from a page."""

    page: int
    rectangle: Rectangle
    lines: list[str]


@dataclass(frozen=True)
class Section:
    """Where in the label we are: "5.2", "Warnings and Precautions › Bleeding"."""

    major: int = 0
    number: str = ""
    title: str = ""


@dataclass(frozen=True)
class Piece:
    """A paragraph of body text with the section and the place on the page it came from."""

    text: str
    page: int
    rectangle: Rectangle
    section: Section


@dataclass(frozen=True)
class BlockSpan:
    """Characters start..end of a chunk's text came from this rectangle on this page."""

    start: int
    end: int
    page: int
    rectangle: Rectangle


@dataclass
class Chunk:
    """A passage of one section, small enough to retrieve and cite."""

    section_number: str
    section_title: str
    first_page: int
    last_page: int
    text: str
    spans: list[BlockSpan]
    embedding: bytes | None = None


@dataclass
class ParsedLabel:
    document_id: str
    brand: str
    generic: str
    filename: str
    pages: int
    revised: str
    structured: bool
    indications: str
    chunks: list[Chunk] = field(default_factory=list)


@dataclass(frozen=True)
class Passage:
    """A stored chunk together with the label it belongs to."""

    chunk_id: int
    document_id: str
    brand: str
    generic: str
    section_number: str
    section_title: str
    first_page: int
    last_page: int
    text: str
    spans: list[BlockSpan]

    @property
    def product_name(self) -> str:
        return f"{self.brand} ({self.generic})" if self.generic else self.brand

    @property
    def major_section(self) -> str:
        return self.section_number.split(".")[0]
