"""Adding labels to the library and removing them, for the API and the command-line scripts."""
import shutil
from pathlib import Path
from typing import Any

from . import config
from .labels.parse import parse_label
from .retrieval.index import index
from .store import documents


def pdf_path(document_id: str) -> Path:
    return config.PDF_DIRECTORY / f"{document_id}.pdf"


def add_label(path: Path, filename: str, brand: str = "", generic: str = "") -> dict[str, Any]:
    """Parse, embed and store one PDF. Adding the same file again replaces the earlier copy."""
    label = parse_label(path, filename, brand, generic)
    index.embed_chunks(label)
    stored_pdf = pdf_path(label.document_id)
    if path.resolve() != stored_pdf.resolve():
        shutil.copyfile(path, stored_pdf)
    documents.save_label(label)
    index.reload()
    return documents.get_document(label.document_id)  # type: ignore[return-value]


def remove_label(document_id: str) -> None:
    documents.delete_document(document_id)
    pdf_path(document_id).unlink(missing_ok=True)
    index.reload()
