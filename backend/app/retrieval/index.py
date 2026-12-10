"""Hybrid search over the stored passages.

BM25 finds exact drug names, doses and lab values; embeddings find paraphrases ("kidney
problems" for "renal impairment"). The two rankings are combined with Reciprocal Rank Fusion.
The index is rebuilt in memory from the database whenever the library changes. On Lambda several
copies of the API run at once, so each checks the library's version before it answers.
"""
import threading
from dataclasses import dataclass, field
from typing import Callable

import numpy as np
from rank_bm25 import BM25Okapi

from .. import config
from ..labels.model import Chunk, ParsedLabel, Passage
from ..store import documents
from .embedder import PASSAGES_PER_BATCH, Embedder
from .tokens import passage_for_indexing, text_for_indexing, tokenize

RANK_FUSION_CONSTANT = 60  # the usual k of Reciprocal Rank Fusion: score = sum of 1 / (k + rank)
CANDIDATES_PER_RANKING = 40

EmbeddingProgress = Callable[[int, int], None]  # (passages embedded so far, passages in all)


@dataclass(frozen=True)
class RankedPassage:
    passage: Passage
    score: float
    lexical_rank: int | None  # place in the BM25 ranking, if it made the candidates
    semantic_rank: int | None  # place in the embedding ranking


@dataclass(frozen=True)
class Snapshot:
    """The index contents at one moment, swapped as a whole when the library changes."""

    passages: list[Passage] = field(default_factory=list)
    lexical: BM25Okapi | None = None
    vectors: np.ndarray | None = None
    version: tuple[int, str] | None = None  # the library's version when it was read


def _top_ranks(scores: np.ndarray, allowed: np.ndarray, minimum: float) -> dict[int, int]:
    """{passage index: rank from 1} for the best allowed scores above the minimum."""
    scores = np.where(allowed, scores, -np.inf)
    best = np.argsort(-scores)[:CANDIDATES_PER_RANKING]
    return {int(index): rank for rank, index in enumerate(best, start=1) if scores[index] > minimum}


class HybridIndex:
    def __init__(self) -> None:
        self.embedder = Embedder()
        self._snapshot = Snapshot()
        self._lock = threading.Lock()

    @property
    def uses_embeddings(self) -> bool:
        return config.RETRIEVER == "hybrid"

    @property
    def passages(self) -> list[Passage]:
        return self._snapshot.passages

    def embed_chunks(self, label: ParsedLabel, progress: EmbeddingProgress) -> None:
        """Fill in each chunk's embedding before the label is stored. `progress` hears the count
        before the first batch and after every batch."""
        if not self.uses_embeddings or not label.chunks:
            return
        product_name = f"{label.brand} ({label.generic})" if label.generic else label.brand
        texts = [text_for_indexing(product_name, chunk.section_title, chunk.text) for chunk in label.chunks]
        total = len(texts)
        progress(0, total)
        vectors = self.embedder.passage_vectors(texts)
        chunk: Chunk
        for done, (chunk, vector) in enumerate(zip(label.chunks, vectors), start=1):
            chunk.embedding = vector.tobytes()
            if done % PASSAGES_PER_BATCH == 0 or done == total:
                progress(done, total)

    def _vectors(self, stored: list[tuple[Passage, bytes | None]]) -> np.ndarray | None:
        """The embedding matrix, embedding first any passage stored without one."""
        if not self.uses_embeddings or not stored:
            return None
        missing = [passage for passage, embedding in stored if embedding is None]
        fresh: dict[int, bytes] = {}
        if missing:
            vectors = self.embedder.embed_passages([passage_for_indexing(p) for p in missing])
            fresh = {passage.chunk_id: vector.tobytes() for passage, vector in zip(missing, vectors)}
            documents.set_embeddings(fresh)
        return np.vstack([np.frombuffer(embedding or fresh[passage.chunk_id], dtype=np.float32)
                          for passage, embedding in stored])

    def reload(self) -> None:
        # The version is read first: a label stored meanwhile makes the next refresh read again.
        version = documents.library_version()
        stored = documents.all_passages()
        passages = [passage for passage, _embedding in stored]
        lexical = BM25Okapi([tokenize(passage_for_indexing(p)) for p in passages]) if passages else None
        snapshot = Snapshot(passages, lexical, self._vectors(stored), version)
        with self._lock:
            self._snapshot = snapshot

    def refresh(self) -> None:
        """Reload if the library changed since this copy of the API last read it, perhaps through
        another copy. Costs one small query when nothing changed."""
        if documents.library_version() != self._snapshot.version:
            self.reload()

    def search(self, query: str, document_ids: list[str] | None = None, limit: int | None = None,
               major_section: str | None = None) -> list[RankedPassage]:
        """The best passages for a query, optionally within some labels or one major section."""
        snapshot = self._snapshot
        limit = limit or config.PASSAGES_PER_QUESTION
        if snapshot.lexical is None:
            return []
        allowed = np.array([
            (not document_ids or passage.document_id in document_ids)
            and (not major_section or passage.major_section == major_section)
            for passage in snapshot.passages
        ])
        if not allowed.any():
            return []
        lexical_scores = np.asarray(snapshot.lexical.get_scores(tokenize(query)), dtype=np.float64)
        lexical = _top_ranks(lexical_scores, allowed, minimum=0.0)
        semantic: dict[int, int] = {}
        if snapshot.vectors is not None:
            semantic = _top_ranks(snapshot.vectors @ self.embedder.embed_query(query), allowed, -np.inf)
        return _fuse(snapshot.passages, lexical, semantic, limit)


def _fuse(passages: list[Passage], lexical: dict[int, int], semantic: dict[int, int],
          limit: int) -> list[RankedPassage]:
    """Reciprocal Rank Fusion of the two rankings; ties keep label order."""
    scored = []
    for index in set(lexical) | set(semantic):
        ranks = [rank for rank in (lexical.get(index), semantic.get(index)) if rank is not None]
        score = sum(1.0 / (RANK_FUSION_CONSTANT + rank) for rank in ranks)
        scored.append((-score, index))
    return [RankedPassage(passages[index], round(-negative_score, 5), lexical.get(index), semantic.get(index))
            for negative_score, index in sorted(scored)[:limit]]


index = HybridIndex()
