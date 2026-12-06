"""Routes for the label library: list, upload, remove, serve the PDF, locate a quote."""
import logging
import tempfile
from dataclasses import asdict
from functools import partial
from pathlib import Path as FilePath
from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Path, Query, UploadFile
from fastapi.responses import FileResponse

from .. import config, library
from ..labels import locate
from ..labels.parse import UnreadablePdf
from ..store import documents
from .guards import NEEDS_ACCESS, NEEDS_THE_OWNER, owner, visitor_with_access
from .schemas.common import problem
from .schemas.labels import AddingEvent, Highlight, Label, LabelRemoved
from .schemas.stream import EventStream
from .streaming import SECONDS_BETWEEN_KEEP_ALIVES, Report, stream_work

log = logging.getLogger("medinfo.labels")

# Reading and adding labels needs open access; removing one is the owner's alone.
router = APIRouter(prefix="/api/documents", tags=["Labels"], dependencies=[Depends(visitor_with_access)],
                   responses=NEEDS_ACCESS)
PDF_SIGNATURE = b"%PDF"
BYTES_PER_MEGABYTE = 1024 * 1024
ADDING_STREAM = (
    "A stream of server-sent events, written as for `POST /api/chat`. A `progress` event comes as each "
    "step begins: `reading`, then `embedding` after every batch of passages (when search uses "
    "embeddings), then `indexing`. The last event is the stored `label`, or an `error` that says why "
    f"the label could not be added. A step that runs quiet for {SECONDS_BETWEEN_KEEP_ALIVES} seconds "
    "sends a comment line, `: still working`, so the connection is never silent for long.")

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


@router.post("", summary="Add a label", response_class=EventStream,
             responses={200: {"model": AddingEvent, "description": ADDING_STREAM},
                        413: problem("The file is larger than the upload limit.",
                                     f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB."),
                        415: problem("The file is not a PDF.", "Only PDF files are supported.")},
             description=f"Reads a prescribing-information PDF, cuts it into passages by label section, "
                         f"indexes them for search, and stores the file. Adding the same file again "
                         f"replaces the earlier copy. The limit is {config.MAX_UPLOAD_MEGABYTES} MB.\n\n"
                         f"The size and type are checked first. After that the reply streams each step, "
                         f"because a long label can take minutes to index on a small server. A PDF with "
                         f"no text to read, such as a scan, ends the stream with an `error`.")
async def add_label(
        file: UploadFile = File(description="The label as a PDF with a text layer."),
        brand: str = Form("", description="Overrides the brand name read from the label."),
        generic: str = Form("", description="Overrides the generic name read from the label.")):
    data = await file.read()
    if len(data) > config.MAX_UPLOAD_MEGABYTES * BYTES_PER_MEGABYTE:
        raise HTTPException(413, f"File is larger than {config.MAX_UPLOAD_MEGABYTES} MB.")
    if not data.startswith(PDF_SIGNATURE):
        raise HTTPException(415, "Only PDF files are supported.")
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf", dir=config.PDF_DIRECTORY) as upload:
        upload.write(data)
    filename = FilePath(file.filename or "label.pdf").name
    adding = partial(_add_upload, FilePath(upload.name), filename, brand, generic)
    # "X-Accel-Buffering: no" keeps a reverse proxy from holding the stream back.
    return EventStream(stream_work(adding), headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


def _add_upload(upload: FilePath, filename: str, brand: str, generic: str, report: Report) -> None:
    """Add the uploaded file to the library, reporting each step; the last event says how it ended."""
    try:
        stored = library.add_label(upload, filename, brand, generic,
                                   lambda step: report("progress", asdict(step)))
        report("label", Label.model_validate(_as_label(stored)).model_dump())
    except UnreadablePdf as error:
        report("error", {"message": str(error)})
    except Exception as error:  # shown as it is, like a failed chat turn; nothing stands in for the label
        log.exception("adding %s failed", filename)
        report("error", {"message": f"The label could not be added: {error}"})
    finally:
        upload.unlink(missing_ok=True)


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
