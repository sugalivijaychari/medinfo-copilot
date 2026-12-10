"""Shapes of sending a label's file: where to send it, its arrival, and the request that adds it."""
from typing import Annotated

from pydantic import BaseModel, Field

UploadId = Annotated[str, Field(description="Names one upload; given by `POST /api/documents/uploads`.",
                                pattern="^[0-9a-f]{32}$", examples=["3f9a0c1e5b7d4f2a8c6e0b1d3f5a7c9e"])]


class UploadTarget(BaseModel):
    """Where to send one PDF. Post `fields` and then the file, named `file`, as `multipart/form-data`."""

    upload_id: UploadId
    url: str = Field(description="The address to post the form to: the label bucket's on AWS, the API's own "
                                 "on a laptop.",
                     examples=["https://medinfo-labels-123456789012.s3.ap-south-1.amazonaws.com/"])
    fields: dict[str, str] = Field(description="Form fields to send before the file, exactly as given. On "
                                               "AWS they carry the signature; on a laptop there are none.")


class UploadReceived(BaseModel):
    """The file arrived and waits to be added."""

    upload_id: UploadId


class NewLabel(BaseModel):
    """A file that was sent, to be read and added to the library."""

    upload_id: UploadId
    filename: str = Field("label.pdf", max_length=255, examples=["zentravia_label.pdf"],
                          description="The file's name on the visitor's computer.")
    brand: str = Field("", max_length=200, description="Overrides the brand name read from the label.")
    generic: str = Field("", max_length=200, description="Overrides the generic name read from the label.")
