"""Routes that take a label's file before it is added: a form to send it with, and on a laptop the
file itself. On AWS the file goes to the label bucket, because a request to Lambda carries at most 6 MB."""
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Path, UploadFile

from .. import config
from ..store import files
from .guards import NEEDS_ACCESS, visitor_with_access
from .schemas.common import problem
from .schemas.uploads import UploadReceived, UploadTarget

router = APIRouter(prefix="/api/documents/uploads", tags=["Labels"],
                   dependencies=[Depends(visitor_with_access)], responses=NEEDS_ACCESS)
UploadId = Annotated[str, Path(description="The `upload_id` that starting the upload gave.",
                               examples=["3f9a0c1e5b7d4f2a8c6e0b1d3f5a7c9e"])]


@router.post("", summary="Start an upload", response_model=UploadTarget,
             response_description="Where to send the file, and the form fields to send with it.")
def start_upload():
    """The first of three steps to add a label. Post the `fields` given here and then the PDF,
    named `file`, as `multipart/form-data` to `url`; then add the label with `POST /api/documents`.

    On AWS the address is the label bucket's, signed for one PDF within the upload limit for
    ten minutes. On a laptop it is `POST /api/documents/uploads/{upload_id}`.
    """
    return files.new_upload()


@router.post("/{upload_id}", summary="Send the file (on a laptop)", response_model=UploadReceived,
             response_description="The file arrived and waits to be added.",
             responses={404: problem("No such upload here. On AWS files go to the label bucket instead.",
                                     "Unknown upload."),
                        413: problem("The file is larger than the upload limit.",
                                     f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB.")})
async def receive_upload(upload_id: UploadId,
                         file: UploadFile = File(description="The label as a PDF with a text layer.")):
    """The second step on a laptop, where the API keeps the files itself. Start the upload first."""
    if config.LABEL_BUCKET or not files.is_upload_id(upload_id):
        raise HTTPException(404, "Unknown upload.")
    data = await file.read()
    if len(data) > config.MAX_UPLOAD_MEGABYTES * files.BYTES_PER_MEGABYTE:
        raise HTTPException(413, f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB.")
    files.receive_upload(upload_id, data)
    return {"upload_id": upload_id}
