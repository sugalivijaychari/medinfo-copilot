"""Routes for the label library: list, upload, remove, serve the PDF, locate a quote."""
import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool

from .. import config, library
from ..labels import locate
from ..labels.parse import UnreadablePdf
from ..store import documents
from .guards import owner, visitor_with_access

# Reading and adding labels needs open access; removing one is the owner's alone.
router = APIRouter(prefix="/api/documents", dependencies=[Depends(visitor_with_access)])
PDF_SIGNATURE = b"%PDF"
BYTES_PER_MEGABYTE = 1024 * 1024


@router.get("")
def list_documents():
    return [{key: value for key, value in document.items() if key != "indications"}
            | {"has_indications": bool(document["indications"])}
            for document in documents.list_documents()]


@router.post("")
async def upload_document(file: UploadFile = File(...), brand: str = Form(""), generic: str = Form("")):
    data = await file.read()
    if len(data) > config.MAX_UPLOAD_MEGABYTES * BYTES_PER_MEGABYTE:
        raise HTTPException(413, f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB.")
    if not data.startswith(PDF_SIGNATURE):
        raise HTTPException(415, "Only PDF files are supported.")
    filename = Path(file.filename or "label.pdf").name
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", dir=config.PDF_DIRECTORY) as upload:
        upload.write(data)
        upload_path = Path(upload.name)
    try:
        return await run_in_threadpool(library.add_label, upload_path, filename, brand, generic)
    except UnreadablePdf as error:
        raise HTTPException(422, str(error)) from error
    finally:
        upload_path.unlink(missing_ok=True)


def _stored_pdf(document_id: str) -> Path:
    """The PDF of a known label. The id is checked first, so it can never be a path."""
    if not document_id.isalnum():
        raise HTTPException(400, "Bad document id.")
    path = library.pdf_path(document_id)
    if not path.exists():
        raise HTTPException(404, "Unknown document.")
    return path


@router.delete("/{document_id}", dependencies=[Depends(owner)])
def delete_document(document_id: str):
    _stored_pdf(document_id)
    library.remove_label(document_id)
    return {"deleted": document_id}


@router.get("/{document_id}/file")
def document_file(document_id: str):
    return FileResponse(_stored_pdf(document_id), media_type="application/pdf",
                        headers={"Content-Disposition": "inline"})


@router.get("/{document_id}/highlight")
def document_highlight(document_id: str, page: int = Query(ge=1), q: str = "",
                       chunk_id: int | None = None):
    """Where to draw the highlight for a cited quote.

    The quote is searched word for word. When none of it is found (a table, unusual spacing),
    the answer is the text blocks of the cited passage on that page, marked approximate.
    """
    try:
        highlight = locate.find_quote(_stored_pdf(document_id), page, q)
    except IndexError as error:
        raise HTTPException(400, "Page out of range.") from error
    found = {"page": highlight.page, "width": highlight.width, "height": highlight.height,
             "rects": highlight.rectangles, "partial": highlight.partial}
    if highlight.rectangles:
        return found
    passage = documents.get_passage(chunk_id) if chunk_id is not None else None
    belongs_here = passage is not None and passage.document_id == document_id
    blocks = locate.passage_rectangles(passage, page) if belongs_here else []
    return {**found, "rects": blocks, "approximate": True}
