"""Routes about the service itself: whether it is up, and what it has done so far."""
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from .. import config, overview
from ..access.model import AccessRequest
from ..retrieval.index import index
from ..store import audit, cases, documents
from .guards import NEEDS_ACCESS, conversation_prefix, visitor_with_access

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
    index.refresh()
    return {
        "status": "ok",
        "api_key_configured": config.api_key_configured(),
        "model": config.MODEL,
        "retriever": config.RETRIEVER,
        "embedding_model": config.EMBEDDING_MODEL if index.uses_embeddings else None,
        "documents": len(documents.list_documents()),
        "chunks": len(index.passages),
    }


@router.get("/overview", summary="Summarise the activity", response_model=overview.Overview,
            response_description="The counts, for the caller's own conversations or for everyone's.",
            responses=NEEDS_ACCESS)
def read_overview(visitor: AccessRequest = Depends(visitor_with_access)):
    """The numbers behind the overview screen: how many messages were asked and what became of
    each, the review queue by kind and status, and the size of the label library. A visitor's
    numbers cover their own conversations; the owner's cover everyone's.
    """
    prefix = conversation_prefix(visitor)
    return overview.summarise(audit.list_for_counting(prefix), cases.list_cases(prefix),
                              documents.list_documents(), sees_everyone=visitor.is_owner)
