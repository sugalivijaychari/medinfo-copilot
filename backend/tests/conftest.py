"""Shared set-up: a temporary data folder, no network, and the fictional sample label."""
import os
import sys
import tempfile
from pathlib import Path

BACKEND_DIRECTORY = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIRECTORY))
sys.path.insert(0, str(Path(__file__).resolve().parent))

# Set before the application is imported, because app.config reads them once.
os.environ["MEDINFO_DATA_DIR"] = tempfile.mkdtemp(prefix="medinfo-test-")
os.environ["MEDINFO_RETRIEVER"] = "bm25"  # no embedding model download in tests
os.environ["ANTHROPIC_API_KEY"] = ""  # set but empty, so a developer's .env cannot reach the paid API
os.environ["ANTHROPIC_AUTH_TOKEN"] = ""
os.environ["MEDINFO_OWNER_EMAIL"] = "owner@example.test"
os.environ["MEDINFO_SECRET_KEY"] = "a-key-used-only-by-the-tests"
os.environ["MEDINFO_EMAIL_DELIVERY"] = "log"
os.environ["MEDINFO_COOKIE_SECURE"] = "0"  # the test client talks plain HTTP

import pytest  # noqa: E402
from sample_label import write_sample_label  # noqa: E402

from app import config, library  # noqa: E402
from app.store import access as access_store, connection  # noqa: E402


@pytest.fixture(scope="session")
def sample_pdf() -> Path:
    return write_sample_label(config.DATA_DIRECTORY / "zentravia_sample_label.pdf")


@pytest.fixture(scope="session")
def sample_document(sample_pdf: Path) -> dict:
    """The sample label added to a fresh library."""
    connection.create_tables()
    access_store.create_table()
    return library.add_label(sample_pdf, sample_pdf.name)
