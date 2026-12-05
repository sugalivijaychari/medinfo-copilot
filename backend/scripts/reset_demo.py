"""Clear the case queue and the audit trail before a demo. Loaded labels are kept.

    python scripts/reset_demo.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.store import audit, cases, connection, documents  # noqa: E402

connection.create_tables()
cases.delete_cases()
audit.delete_entries()
brands = ", ".join(document["brand"] for document in documents.list_documents())
print("Cleared cases and audit trail. Labels kept:", brands or "none")
