"""The local embedding model (ONNX, runs on CPU, no API key)."""
import threading

import numpy as np

from .. import config

SMALLEST_NORM = 1e-9  # guards the division for an all-zero vector
# How many passages go through the model at once. Memory grows with this number: a whole
# label in one batch needed about 1.3 GB, more than a small server has to spare.
PASSAGES_PER_BATCH = 8


class Embedder:
    """Loads the model on first use. A model that cannot load is an error, never a silent skip."""

    def __init__(self) -> None:
        self._model = None
        self._lock = threading.Lock()

    def _loaded_model(self):
        if self._model is None:
            with self._lock:
                if self._model is None:
                    from fastembed import TextEmbedding  # imported late: it is slow to import

                    self._model = TextEmbedding(model_name=config.EMBEDDING_MODEL)
        return self._model

    def warm_up(self) -> None:
        self._loaded_model()

    @staticmethod
    def _unit_length(vectors: np.ndarray) -> np.ndarray:
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        return (vectors / np.clip(norms, SMALLEST_NORM, None)).astype(np.float32)

    def embed_passages(self, texts: list[str]) -> np.ndarray:
        """One unit-length vector per text, shaped (len(texts), dimensions)."""
        vectors = list(self._loaded_model().passage_embed(texts, batch_size=PASSAGES_PER_BATCH))
        return self._unit_length(np.array(vectors, dtype=np.float32))

    def embed_query(self, text: str) -> np.ndarray:
        vectors = list(self._loaded_model().query_embed([text]))
        return self._unit_length(np.array(vectors, dtype=np.float32))[0]
