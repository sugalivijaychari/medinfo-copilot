"""Routes for the label library: list, upload, remove, serve the PDF, locate a quote."""
import tempfile
from pathlib import Path as FilePath
from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Path, Query, UploadFile
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool

from .. import config, library
from ..labels import locate
from ..labels.parse import UnreadablePdf
from ..store import documents
from .guards import NEEDS_ACCESS, NEEDS_THE_OWNER, owner, visitor_with_access
from .schemas.common import problem
from .schemas.labels import Highlight, Label, LabelRemoved

# Reading and adding labels needs open access; removing one is the owner's alone.
router = APIRouter(prefix="/api/documents", tags=["Labels"], dependencies=[Depends(visitor_with_access)],
                   responses=NEEDS_ACCESS)
PDF_SIGNATURE = b"%PDF"
BYTES_PER_MEGABYTE = 1024 * 1024

LabelId = Annotated[str, Path(description="The label's `id`, as the list of labels gives it.",
                              examples=["9c1f04ab37de"])]
A_FILE = {"type": "string", "format": "binary"}
UNKNOWN_LABEL = {400: problem("The id is not letters and digits only.", "Bad document id."),
                 404: problem("No label has this id.", "Unknown document.")}


def _as_label(document: dict[str, Any]) -> dict[str, Any]:
    """A stored label as the API shows it: whether section 1 was found, not its whole text."""
    shown = {key: value for key, value in document.items() if key != "indications"}
    return shown | {"has_indications": bool(document["indications"])}


@router.get("", summary="List the labels", response_model=list[Label],
            response_description="The labels, by brand name.")
def list_labels():
    """Every label in the library, in order of brand name. All visitors share one library."""
    return [_as_label(document) for document in documents.list_documents()]


@router.post("", summary="Add a label", response_model=Label,
             response_description="The label as it was stored.",
             responses={413: problem("The file is larger than the upload limit.",
                                     f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB."),
                        415: problem("The file is not a PDF.", "Only PDF files are supported."),
                        422: problem("The PDF has no text to read, as with a scan. A missing form field "
                                     "also answers 422, with a list in `detail`.",
                                     "No extractable text found. Scanned PDFs need OCR before upload.")},
             description=f"Reads a prescribing-information PDF, cuts it into passages by label section, "
                         f"indexes them for search, and stores the file. Adding the "
                         f"same file again replaces the earlier copy. The limit is "
                         f"{config.MAX_UPLOAD_MEGABYTES} MB. The reply comes once indexing is done, "
                         f"which takes longer for a long label.")
async def add_label(
        file: UploadFile = File(description="The label as a PDF with a text layer."),
        brand: str = Form("", description="Overrides the brand name read from the label."),
        generic: str = Form("", description="Overrides the generic name read from the label.")):
    data = await file.read()
    if len(data) > config.MAX_UPLOAD_MEGABYTES * BYTES_PER_MEGABYTE:
        raise HTTPException(413, f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB.")
    if not data.startswith(PDF_SIGNATURE):
        raise HTTPException(415, "Only PDF files are supported.")
    filename = FilePath(file.filename or "label.pdf").name
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", dir=config.PDF_DIRECTORY) as upload:
        upload.write(data)
        upload_path = FilePath(upload.name)
    try:
        return _as_label(await run_in_threadpool(library.add_label, upload_path, filename, brand, generic))
    except UnreadablePdf as error:
        raise HTTPException(422, str(error)) from error
    finally:
        upload_path.unlink(missing_ok=True)


def _stored_pdf(document_id: str) -> FilePath:
    """The PDF of a known label. The id is checked first, so it can never be a path."""
    if not document_id.isalnum():
        raise HTTPException(400, "Bad document id.")
    path = library.pdf_path(document_id)
    if not path.exists():
        raise HTTPException(404, "Unknown document.")
    return path


@router.delete("/{document_id}", summary="Remove a label", response_model=LabelRemoved,
               response_description="The label was removed.",
               dependencies=[Depends(owner)], responses={**NEEDS_THE_OWNER, **UNKNOWN_LABEL})
def remove_label(document_id: LabelId):
    """Removes the label, its passages and its PDF. Only the owner may. Cases and audit entries
    that cite the label are kept.
    """
    _stored_pdf(document_id)
    library.remove_label(document_id)
    return {"deleted": document_id}


@router.get("/{document_id}/file", summary="Get the label's PDF", response_class=FileResponse,
            responses={200: {"description": "The PDF, to be shown in the page.",
                             "content": {"application/pdf": {"schema": A_FILE}}},
                       **UNKNOWN_LABEL})
def read_label_file(document_id: LabelId):
    """The file exactly as it was uploaded. The label viewer draws its highlights over it."""
    return FileResponse(_stored_pdf(document_id), media_type="application/pdf",
                        headers={"Content-Disposition": "inline"})


@router.get("/{document_id}/highlight", summary="Locate a quote on a page", response_model=Highlight,
            response_description="The rectangles to shade on the page.",
            responses={400: problem("The id is malformed, or the label has no such page.",
                                    "Page out of range."),
                       404: UNKNOWN_LABEL[404]})
def locate_quote(
        document_id: LabelId,
        page: int = Query(ge=1, description="The page to search, counted from 1.", examples=[2]),
        q: str = Query("", description="The quote to find, usually the `cited_text` of a citation."),
        chunk_id: int | None = Query(None, description="The cited passage. When the quote is not found, "
                                                       "its text blocks on the page are returned.")):
    """Where to draw the highlight for a cited quote.

    The quote is searched word for word, sentence by sentence. When none of it is found (a
    table, unusual spacing), the answer is the text blocks of the cited passage on that page,
    marked `approximate`.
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
