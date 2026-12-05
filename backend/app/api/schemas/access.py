"""Shapes of the access routes: the form, the emailed code, and where a browser stands."""
from typing import Literal

from pydantic import BaseModel, Field

from .common import Timestamp


class AccessForm(BaseModel):
    """What a visitor fills in to ask for access. Every field is needed, up to 120 characters."""

    first_name: str = Field(examples=["Asha"])
    last_name: str = Field(examples=["Rao"])
    email: str = Field(description="Where the six-digit code is sent.", examples=["asha.rao@example.com"])
    company: str = Field(examples=["Example Pharma"])


class CodeSent(BaseModel):
    """A code is on its way. The request is not verified until the code comes back."""

    request_id: str = Field(description="Names this request when the code is sent to `/api/access/verify`.",
                            examples=["3f9c2a7b1d5e4c80"])
    email: str = Field(description="The address the code went to, trimmed and in lower case.",
                       examples=["asha.rao@example.com"])


class CodeForm(BaseModel):
    """The code from the email, with the request it belongs to."""

    request_id: str = Field(description="The `request_id` that `/api/access/request` returned.",
                            examples=["3f9c2a7b1d5e4c80"])
    code: str = Field(description="The six digits from the email.", examples=["482913"])


class AccessState(BaseModel):
    """Where this browser stands. When nobody has asked from it, only `status` is present."""

    status: Literal["none", "unverified", "pending", "approved", "declined", "expired"] = Field(
        description="`none`: nobody has asked from this browser. `unverified`: a code was emailed and has "
                    "not been entered. `pending`: the email is proven and the owner has been asked. "
                    "`approved`: access is open. `declined`: the owner said no. `expired`: approved, but "
                    "the access window has closed.")
    first_name: str | None = Field(default=None, examples=["Asha"])
    email: str | None = Field(default=None, examples=["asha.rao@example.com"])
    is_owner: bool | None = Field(default=None, description="The owner has no question limit and may "
                                                             "remove labels.")
    access_expires_at: Timestamp | None = Field(default=None, description="When the access window closes; "
                                                                          "null until the owner approves.")
    questions_left: int | None = Field(default=None, description="Questions that can still be asked; null "
                                                                 "for the owner, who has no limit.",
                                       examples=[30])
