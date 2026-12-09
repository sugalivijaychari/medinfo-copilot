"""Runtime settings, each overridable from backend/.env."""
import os
from pathlib import Path

from dotenv import load_dotenv

from . import parameters

BACKEND_DIRECTORY = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIRECTORY / ".env")
# On AWS the secrets come from Parameter Store, before any setting below reads them.
parameters.load(os.getenv("MEDINFO_PARAMETERS", ""))

DATA_DIRECTORY = Path(os.getenv("MEDINFO_DATA_DIR", str(BACKEND_DIRECTORY / "data")))
PDF_DIRECTORY = DATA_DIRECTORY / "pdfs"
DATABASE_PATH = DATA_DIRECTORY / "medinfo.db"
PDF_DIRECTORY.mkdir(parents=True, exist_ok=True)

# Storage. With an Aurora DSQL endpoint the tables live in that cluster and the label PDFs in an
# S3 bucket, so every copy of the API on Lambda sees the same library. Without one, both stay in
# DATA_DIRECTORY, as on a laptop and in the tests.
DSQL_ENDPOINT = os.getenv("MEDINFO_DSQL_ENDPOINT", "")
# The database role to sign in as: "admin" for the set-up scripts, the API's own role otherwise.
DSQL_USER = os.getenv("MEDINFO_DSQL_USER", "")
LABEL_BUCKET = os.getenv("MEDINFO_LABEL_BUCKET", "")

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


# Access. Visitors ask for access, prove their email with a code, and wait for the owner.
OWNER_EMAIL = os.getenv("MEDINFO_OWNER_EMAIL", "").strip().lower()
# Signs the approve and decline links and hashes codes and session tokens. Must be set.
SECRET_KEY = os.getenv("MEDINFO_SECRET_KEY", "")
# The address visitors use, for the links inside emails.
PUBLIC_URL = os.getenv("MEDINFO_PUBLIC_URL", "http://localhost:5173").rstrip("/")
ACCESS_HOURS = int(os.getenv("MEDINFO_ACCESS_HOURS", "24"))
QUESTIONS_PER_ACCESS = int(os.getenv("MEDINFO_QUESTIONS_PER_ACCESS", "30"))
# Browsers send a "Secure" cookie over HTTPS only, so local development over HTTP turns it off.
COOKIE_SECURE = os.getenv("MEDINFO_COOKIE_SECURE", "1") != "0"

# Email. "ses" sends through Amazon SES; "log" writes each email to the server log, for
# development on a machine with no AWS account. There is no default: it must be chosen.
EMAIL_DELIVERY = os.getenv("MEDINFO_EMAIL_DELIVERY", "")
EMAIL_FROM = os.getenv("MEDINFO_EMAIL_FROM", "")
# The region whose SES sends the mail. No default: the sender is verified in one region only,
# and guessing another would fail at the first email instead of at start-up.
AWS_REGION = os.getenv("AWS_REGION", os.getenv("AWS_DEFAULT_REGION", ""))


def access_settings_missing() -> list[str]:
    """The names of required access settings that are not set."""
    required = {"MEDINFO_OWNER_EMAIL": OWNER_EMAIL, "MEDINFO_SECRET_KEY": SECRET_KEY,
                "MEDINFO_EMAIL_DELIVERY": EMAIL_DELIVERY}
    if EMAIL_DELIVERY == "ses":
        required["MEDINFO_EMAIL_FROM"] = EMAIL_FROM
        required["AWS_REGION"] = AWS_REGION
    return [name for name, value in required.items() if not value]


def storage_settings_missing() -> list[str]:
    """The names of storage settings that are not set. Both stores move to AWS together or not at all."""
    if not DSQL_ENDPOINT and not LABEL_BUCKET:
        return []
    required = {"MEDINFO_DSQL_ENDPOINT": DSQL_ENDPOINT, "MEDINFO_DSQL_USER": DSQL_USER,
                "MEDINFO_LABEL_BUCKET": LABEL_BUCKET, "AWS_REGION": AWS_REGION}
    return [name for name, value in required.items() if not value]
