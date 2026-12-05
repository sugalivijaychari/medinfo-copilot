"""Shapes of the review queue: a case, what each kind of case carries, and a reviewer's update."""
from typing import Literal

from pydantic import BaseModel, Field

from .common import Timestamp
from .triage import AdverseEventReport

CaseKind = Literal["adverse_event", "mi_request", "product_complaint"]
CaseStatus = Literal["new", "in_review", "submitted", "closed"]


class LabelMention(BaseModel):
    """Where one event term appears in the label's risk sections. A text match, not an assessment."""

    term: str = Field(description="An event term from the report.")
    sections: list[str] = Field(description="Boxed Warning, Warnings and Precautions or Adverse Reactions "
                                            "sections whose text contains the term; empty when none does.")


class AdverseEventReview(AdverseEventReport):  # type: ignore[valid-type, misc]
    """An adverse event case: what was extracted, and what code worked out for the reviewer."""

    criteria: dict[str, bool] = Field(
        description="The four things a valid case needs, and whether each is present: `patient`, "
                    "`reporter`, `suspect_product`, `event`.",
        examples=[{"patient": True, "reporter": True, "suspect_product": True, "event": True}])
    valid_case: bool = Field(description="True when all four criteria are present.")
    missing: list[str] = Field(description="The criteria still to be collected from the reporter, in words.")
    emergency: bool = Field(description="True when triage judged someone may be in immediate danger.")
    label_mentions: list[LabelMention] = Field(description="Where each event term appears in the label.")
    reporting_note: str = Field(description="What the seriousness means for reporting. A person confirms it.")


class OffLabelRequest(BaseModel):
    """A Medical Information request: a question about a use outside the approved labeling."""

    question: str = Field(description="The question as it was asked.")
    reason: str = Field(description="Why triage judged it to be outside the label.")


class ProductComplaint(BaseModel):
    """A product quality complaint: a reported defect in the product itself."""

    description: str = Field(description="The message that reported the defect.")


class Case(BaseModel):
    """One item routed to a person for review."""

    id: str = Field(description="A prefix for the kind (`AE`, `MIR`, `PQC`), the day it was opened, and "
                                "a number within the kind.", examples=["AE-20261206-0003"])
    kind: CaseKind
    status: CaseStatus = Field(description="Every case opens as `new`. Only a reviewer moves it on.")
    created_at: Timestamp
    updated_at: Timestamp
    product: str = Field(description="The product concerned; empty when the message named none.")
    audience: str = Field(description="Who the chat was set to when the message came: `hcp` or `patient`.")
    conversation_id: str = Field(description="The conversation the message came from, led by the "
                                             "visitor's id.")
    source_text: str = Field(description="The message, word for word.")
    payload: AdverseEventReview | OffLabelRequest | ProductComplaint = Field(
        description="What the case carries. Its shape follows `kind`.")
    reviewer_notes: str = Field(description="Free text kept by the reviewer; empty until one writes it.")


class CaseUpdate(BaseModel):
    """What a reviewer changes. A field left out, or sent as null, is left as it is."""

    status: CaseStatus | None = Field(default=None, examples=["in_review"])
    reviewer_notes: str | None = Field(default=None,
                                       examples=["Called the reporter; awaiting the discharge letter."])
