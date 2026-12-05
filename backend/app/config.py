"""Runtime settings, each overridable from backend/.env."""
import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIRECTORY = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIRECTORY / ".env")

DATA_DIRECTORY = Path(os.getenv("MEDINFO_DATA_DIR", str(BACKEND_DIRECTORY / "data")))
PDF_DIRECTORY = DATA_DIRECTORY / "pdfs"
DATABASE_PATH = DATA_DIRECTORY / "medinfo.db"
PDF_DIRECTORY.mkdir(parents=True, exist_ok=True)

# Claude
MODEL = os.getenv("MEDINFO_MODEL", "claude-opus-5-5")
ANSWER_EFFORT = os.getenv("MEDINFO_ANSWER_EFFORT", "medium")
TRIAGE_EFFORT = os.getenv("MEDINFO_TRIAGE_EFFORT", "low")

# Retrieval. "hybrid" needs the embedding model and fails loudly without it; "bm25" is an
# explicit choice for tests and machines that cannot run the model, never a silent downgrade.
RETRIEVER = os.getenv("MEDINFO_RETRIEVER", "hybrid")
EMBEDDING_MODEL = os.getenv("MEDINFO_EMBED_MODEL", "BAAI/bge-small-en-v1.5")
PASSAGES_PER_QUESTION = int(os.getenv("MEDINFO_TOP_K", "8"))
CHUNK_CHARACTERS = int(os.getenv("MEDINFO_CHUNK_CHARS", "1200"))

MAX_UPLOAD_MEGABYTES = int(os.getenv("MEDINFO_MAX_UPLOAD_MB", "40"))


def api_key_configured() -> bool:
    """True when the Anthropic SDK has a credential to resolve."""
    return bool(os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN"))
