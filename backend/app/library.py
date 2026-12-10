"""Adding labels to the library and removing them, for the API and the command-line scripts."""
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Literal

from .labels.parse import parse_label
from .retrieval.index import index
from .store import documents, files


@dataclass(frozen=True)
class Step:
    """How far adding a label has got. A long label spends minutes embedding on a small server."""

    stage: Literal["reading", "embedding", "indexing"]
    done: int | None = None  # passages embedded so far; only while embedding
    total: int | None = None  # passages to embed; only while embedding


Progress = Callable[[Step], None]


def _unreported(_step: Step) -> None:
    """For callers that do not follow the steps, such as the command-line scripts."""


def add_label(path: Path, filename: str, brand: str = "", generic: str = "",
              progress: Progress = _unreported) -> dict[str, Any]:
    """Parse, embed and store one PDF, telling `progress` as each step begins. Adding the same
    file again replaces the earlier copy."""
    progress(Step("reading"))
    label = parse_label(path, filename, brand, generic)
    index.embed_chunks(label, lambda done, total: progress(Step("embedding", done, total)))
    progress(Step("indexing"))
    files.keep_label_pdf(path, label.document_id)  # before the row, so a stored label always has its file
    documents.save_label(label)
    index.reload()
    return documents.get_document(label.document_id)  # type: ignore[return-value]


def remove_label(document_id: str) -> None:
    documents.delete_document(document_id)
    files.delete_label_pdf(document_id)
    index.reload()
