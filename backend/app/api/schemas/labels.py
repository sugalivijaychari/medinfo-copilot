"""Shapes of the label library: a stored label, the steps of adding one, a removal, and where a
quote sits on a page."""
from typing import Annotated, Literal

from pydantic import BaseModel, Field

from .common import Timestamp


class Label(BaseModel):
    """One prescribing-information PDF in the library, after it was parsed and indexed."""

    id: str = Field(description="Derived from the file's contents, so the same PDF always gets the same id.",
                    examples=["9c1f04ab37de"])
    brand: str = Field(description="The brand name read from the label.", examples=["ZENTRAVIA"])
    generic: str = Field(description="The generic name; empty when the label does not show one.",
                         examples=["examplinib"])
    filename: str = Field(examples=["zentravia_label.pdf"])
    pages: int = Field(examples=[18])
    chunk_count: int = Field(description="How many passages the label was cut into for search.",
                             examples=[112])
    revised: str = Field(description="The revision date printed on the label; empty when none was found.",
                         examples=["11/2025"])
    structured: bool = Field(description="True when the label's numbered sections were recognised, so each "
                                         "passage knows which section it belongs to.")
    has_indications: bool = Field(description="True when section 1, Indications and Usage, was found. Triage "
                                              "needs it to tell an off-label question from a label question.")
    uploaded_at: Timestamp


class AddingStep(BaseModel):
    """How far adding the label has got."""

    stage: Literal["reading", "embedding", "indexing"] = Field(
        description="`reading`: the PDF is cut into passages by label section. `embedding`: each passage "
                    "is turned into a vector for search by meaning; sent again after every batch. "
                    "`indexing`: the passages are stored and search is rebuilt.")
    done: int | None = Field(description="Passages embedded so far; null outside `embedding`.", examples=[64])
    total: int | None = Field(description="Passages to embed; null outside `embedding`.", examples=[112])


class AddingFailed(BaseModel):
    message: str = Field(description="Why the label could not be added. Nothing stands in for it.",
                         examples=["No extractable text found. Scanned PDFs need OCR before upload."])


class AddingProgressEvent(BaseModel):
    """A step of adding the label has begun or moved on."""

    event: Literal["progress"]
    data: AddingStep


class LabelAddedEvent(BaseModel):
    """The label as it was stored. The last event when adding succeeds."""

    event: Literal["label"]
    data: Label


class AddingErrorEvent(BaseModel):
    """The label could not be added. The last event when adding fails."""

    event: Literal["error"]
    data: AddingFailed


AddingEvent = Annotated[
    AddingProgressEvent | LabelAddedEvent | AddingErrorEvent,
    Field(discriminator="event"),
]


class LabelRemoved(BaseModel):
    """The label, its passages and its PDF are gone."""

    deleted: str = Field(description="The id of the label that was removed.", examples=["9c1f04ab37de"])


class Highlight(BaseModel):
    """Where to draw the highlight for a quote on one page of a label."""

    page: int = Field(description="The page number, counted from 1.", examples=[2])
    width: float = Field(description="The page width in PDF points.", examples=[612.0])
    height: float = Field(description="The page height in PDF points.", examples=[792.0])
    rects: list[list[float]] = Field(
        description="Rectangles to shade, each `[left, top, right, bottom]` in PDF points from the "
                    "page's top-left corner.",
        examples=[[[72.0, 252.4, 540.0, 264.1]]])
    partial: bool = Field(description="True when some sentence of the quote was not found word for word.")
    approximate: bool = Field(default=False, description="True when none of the quote was found and the "
                                                         "rectangles are the text blocks of the whole "
                                                         "cited passage on that page.")
