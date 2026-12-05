"""Routes about the service itself: whether it is up and how it is set up."""
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from .. import config
from ..retrieval.index import index
from ..store import documents

router = APIRouter(prefix="/api", tags=["Service"])


class Health(BaseModel):
    """The API is up, and this is how it is set up."""

    status: Literal["ok"]
    api_key_configured: bool = Field(description="False means no question can be answered: there is no "
                                                 "credential for the Claude API.")
    model: str = Field(description="The Claude model that screens messages and writes answers.",
                       examples=["claude-opus-5-5"])
    retriever: Literal["hybrid", "bm25"] = Field(description="`hybrid` is keyword search and embeddings, "
                                                             "fused by rank; `bm25` is keyword search alone.")
    embedding_model: str | None = Field(description="The embedding model; null with keyword search alone.",
                                        examples=["BAAI/bge-small-en-v1.5"])
    documents: int = Field(description="Labels in the library.")
    chunks: int = Field(description="Passages in the search index.")


@router.get("/health", summary="Check the service", response_model=Health,
            response_description="The API is up.")
def read_health():
    """Open to anyone, so the landing page and a release script can tell that the API is up.
    It reports settings and counts only, never content.
    """
    return {
        "status": "ok",
        "api_key_configured": config.api_key_configured(),
        "model": config.MODEL,
        "retriever": config.RETRIEVER,
        "embedding_model": config.EMBEDDING_MODEL if index.uses_embeddings else None,
        "documents": len(documents.list_documents()),
        "chunks": len(index.passages),
    }
