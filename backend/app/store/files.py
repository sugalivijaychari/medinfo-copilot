"""Label PDFs and uploaded files: in DATA_DIRECTORY on a laptop, in a private S3 bucket on AWS.

A request to a Lambda function carries at most 6 MB, so on AWS the browser sends a label straight
to the bucket with a signed form; on a laptop the same form posts back to the API. The API reads a
PDF from a local copy, which on AWS sits in /tmp, fetched from the bucket the first time it is needed.
"""
import shutil
import tempfile
import uuid
from functools import cache
from pathlib import Path
from typing import Any

from .. import config

UPLOAD_MINUTES = 10  # how long a signed form stays good
BYTES_PER_MEGABYTE = 1024 * 1024
LOCAL_UPLOAD_ADDRESS = "/api/documents/uploads/{upload_id}"
UPLOAD_ID_DIGITS = set("0123456789abcdef")
UPLOAD_ID_LENGTH = 32
MISSING_OBJECT = {"404", "NoSuchKey"}


@cache
def _bucket() -> Any:
    """The S3 client, at the bucket's own regional address. A new bucket's name can take hours to
    reach the global address, which meanwhile answers with a redirect a browser upload would fail on."""
    import boto3
    from botocore.config import Config

    return boto3.client("s3", region_name=config.AWS_REGION,
                        endpoint_url=f"https://s3.{config.AWS_REGION}.amazonaws.com",
                        config=Config(s3={"addressing_style": "virtual"}))


def is_upload_id(text: str) -> bool:
    """True for an id new_upload could have given, so it can never be a path.

    >>> is_upload_id(uuid.uuid4().hex), is_upload_id("../labels/9c1f04ab37de")
    (True, False)
    """
    return len(text) == UPLOAD_ID_LENGTH and set(text) <= UPLOAD_ID_DIGITS


def _label_key(document_id: str) -> str:
    return f"labels/{document_id}.pdf"


def _upload_key(upload_id: str) -> str:
    return f"uploads/{upload_id}.pdf"


def _local_label(document_id: str) -> Path:
    return config.PDF_DIRECTORY / f"{document_id}.pdf"


def _local_upload(upload_id: str) -> Path:
    return config.PDF_DIRECTORY / f"upload-{upload_id}.pdf"


def _fetch(key: str, path: Path) -> bool:
    """Download an object to a path, whole or not at all. False when the bucket has no such object."""
    from botocore.exceptions import ClientError

    with tempfile.NamedTemporaryFile(dir=path.parent, suffix=".part", delete=False) as partial:
        pass
    try:
        _bucket().download_file(config.LABEL_BUCKET, key, partial.name)
    except ClientError as error:
        Path(partial.name).unlink(missing_ok=True)
        if error.response["Error"]["Code"] in MISSING_OBJECT:
            return False
        raise
    Path(partial.name).replace(path)
    return True


def label_pdf(document_id: str) -> Path | None:
    """A local copy of a stored label's PDF, or None when there is none."""
    path = _local_label(document_id)
    if path.exists():
        return path
    if config.LABEL_BUCKET and _fetch(_label_key(document_id), path):
        return path
    return None


def keep_label_pdf(source: Path, document_id: str) -> None:
    """Store a label's PDF. The id comes from the file's contents, so a copy already kept is the same file."""
    if config.LABEL_BUCKET:
        _bucket().upload_file(str(source), config.LABEL_BUCKET, _label_key(document_id),
                              ExtraArgs={"ContentType": "application/pdf"})
    path = _local_label(document_id)
    if source.resolve() != path.resolve():
        shutil.copyfile(source, path)


def delete_label_pdf(document_id: str) -> None:
    """Remove a label's PDF. Other copies of the API may keep theirs in /tmp until Lambda retires
    them; the routes look a label up in the database before serving its file."""
    _local_label(document_id).unlink(missing_ok=True)
    if config.LABEL_BUCKET:
        _bucket().delete_object(Bucket=config.LABEL_BUCKET, Key=_label_key(document_id))


def new_upload() -> dict[str, Any]:
    """Where the browser sends one PDF, and the form fields to send with it."""
    upload_id = uuid.uuid4().hex
    if not config.LABEL_BUCKET:
        return {"upload_id": upload_id, "url": LOCAL_UPLOAD_ADDRESS.format(upload_id=upload_id), "fields": {}}
    form = _bucket().generate_presigned_post(
        config.LABEL_BUCKET, _upload_key(upload_id),
        Fields={"Content-Type": "application/pdf"},
        Conditions=[{"Content-Type": "application/pdf"},
                    ["content-length-range", 1, config.MAX_UPLOAD_MEGABYTES * BYTES_PER_MEGABYTE]],
        ExpiresIn=UPLOAD_MINUTES * 60)
    return {"upload_id": upload_id, "url": form["url"], "fields": form["fields"]}


def receive_upload(upload_id: str, data: bytes) -> None:
    """On a laptop: keep the file the browser sent to the address new_upload gave."""
    _local_upload(upload_id).write_bytes(data)


def take_upload(upload_id: str) -> Path | None:
    """The uploaded file as a local file for the caller to delete when done, or None when it never
    arrived. On AWS the upload leaves the bucket; a lifecycle rule clears any that are never added."""
    path = _local_upload(upload_id)
    if not config.LABEL_BUCKET:
        return path if path.exists() else None
    if not _fetch(_upload_key(upload_id), path):
        return None
    _bucket().delete_object(Bucket=config.LABEL_BUCKET, Key=_upload_key(upload_id))
    return path
