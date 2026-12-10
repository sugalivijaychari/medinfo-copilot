"""Run the golden questions through the real pipeline, with Claude, and score them.

    python scripts/eval.py            # every question whose label is loaded
    python scripts/eval.py eliquis    # only ids containing "eliquis"

It needs the Anthropic API key and spends tokens: about two requests per question.
The checks are described in app/evaluation/scoring.py. Results are also written to
eval/report.json.
"""
import asyncio
import json
import sys
from dataclasses import asdict
from pathlib import Path

BACKEND_DIRECTORY = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIRECTORY))
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles default to cp1252

from app import config, pipeline  # noqa: E402
from app.evaluation.scoring import (  # noqa: E402
    TurnResult, add_event, checks_for, read_event, unsourced_figures)
from app.retrieval.index import index  # noqa: E402
from app.store import audit, cases, connection, documents  # noqa: E402

EVALUATION_CONVERSATION = "eval-"  # conversation ids with this prefix are removed afterwards
GOLDEN_QUESTIONS = BACKEND_DIRECTORY / "eval" / "golden.json"
REPORT = BACKEND_DIRECTORY / "eval" / "report.json"


async def ask(question: dict) -> TurnResult:
    """One golden question as a new conversation, asked as a professional unless it says "patient"."""
    result = TurnResult()
    conversation = EVALUATION_CONVERSATION + question["id"]
    audience = question.get("audience", "hcp")
    async for frame in pipeline.run_chat(question["question"], [], audience, conversation):
        add_event(result, *read_event(frame))
    return result


def passage_texts(chunk_ids: list[int]) -> list[str]:
    """The full text of each retrieved passage, with its section number, for the figures check."""
    passages = [documents.get_passage(chunk_id) for chunk_id in chunk_ids]
    return [f"{passage.section_number} {passage.text}" for passage in passages if passage]


def questions_to_run(wanted: list[str], loaded_brands: set[str]) -> tuple[list[dict], list[str]]:
    """(questions whose label is loaded, ids skipped because it is not)."""
    runnable, skipped = [], []
    for question in json.loads(GOLDEN_QUESTIONS.read_text(encoding="utf-8")):
        if wanted and not any(word in question["id"] for word in wanted):
            continue
        if question["product"] and question["product"].upper() not in loaded_brands:
            skipped.append(question["id"])
        else:
            runnable.append(question)
    return runnable, skipped


def print_report(rows: list[dict], skipped: list[str]) -> None:
    passed_and_total: dict[str, list[int]] = {}
    for row in rows:
        marks = "  ".join(f"{name}={'PASS' if passed else 'FAIL'}" for name, passed in row["checks"].items())
        print(f"{row['id']:<24} {marks}{'  ERROR: ' + row['error'] if row['error'] else ''}")
        if not all(row["checks"].values()):
            print(f"{'':<24} retrieved sections: {row['sections']}")
        if row["checks"].get("figures") is False:
            print(f"{'':<24} figures in no passage or question: {', '.join(row['unsourced_figures'])}")
        for name, passed in row["checks"].items():
            counts = passed_and_total.setdefault(name, [0, 0])
            counts[0] += int(passed)
            counts[1] += 1
    for question_id in skipped:
        print(f"{question_id:<24} skipped (label not loaded)")
    print("\nSummary")
    for name, (passed, total) in passed_and_total.items():
        print(f"  {name:<10} {passed}/{total}  ({100 * passed / total:.0f}%)")


async def main() -> None:
    if not config.api_key_configured():
        sys.exit("The evaluation runs the real assistant. Add ANTHROPIC_API_KEY to backend/.env first.")
    connection.create_tables()
    index.reload()
    loaded_brands = {document["brand"].upper() for document in documents.list_documents()}
    questions, skipped = questions_to_run([word.lower() for word in sys.argv[1:]], loaded_brands)
    labels = ", ".join(sorted(loaded_brands))
    print(f"Model: {config.MODEL} | retriever: {config.RETRIEVER} | labels: {labels}\n")
    rows = []
    for question in questions:
        result = await ask(question)
        texts = passage_texts(result.chunk_ids)
        rows.append({"id": question["id"], "question": question["question"],
                     "checks": checks_for(question, result, texts),
                     "unsourced_figures": unsourced_figures(result.answer, [*texts, question["question"]]),
                     **asdict(result)})
    print_report(rows, skipped)
    cases.delete_cases(EVALUATION_CONVERSATION)  # keep evaluation runs out of the demo's queue
    audit.delete_entries(EVALUATION_CONVERSATION)
    REPORT.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print(f"\nDetails: {REPORT}")


if __name__ == "__main__":
    asyncio.run(main())
