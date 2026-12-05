# MedInfo Copilot

A medical-information assistant for pharmaceutical products. It answers questions from
healthcare professionals and patients **only from FDA-approved labeling**, cites the exact
passage for every claim, and routes the two things a pharma company is legally obliged to
handle differently:

| Situation | What the app does |
|---|---|
| Question the label answers | Grounded answer; each claim links to the highlighted passage in the PDF |
| Question about an **unapproved (off-label) use** | Does not discuss it; states the approved indications; opens a Medical Information request |
| A described **side effect** ("my father has had nosebleeds since…") | Captures an adverse event case with the four minimum reporting criteria, seriousness and a label check, for human review |
| Possible emergency | Tells the person to call 911 first |

Every turn is written to an audit trail (question, routing decision, retrieved passages,
answer, cited text).

> Demonstration project. Not affiliated with or endorsed by any manufacturer. Not medical advice.
> Use public labels and synthetic patient details only.

## Run it

Prerequisites: Python 3.12, Node 20+.

```powershell
# 1. Backend
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env        # then put your Anthropic API key in .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Or, once both are installed, `.\start.ps1` from the project root opens both and the browser.

Load labels:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\fetch_labels.py           # six public labels, about 12 MB
```

…or use **+ Upload PDF** in the sidebar.

The assistant needs the API key. Without it, or when the model declines or fails, the chat
shows an error that says why. Nothing stands in for a real answer.

## How it works

```
                 ┌──────────────── one chat turn (backend/app/pipeline.py) ────────────────┐
 React UI  ──►   1 Intake triage      Claude, structured output: intent, products,
 (SSE)           │                    adverse-event fields, emergency flag
                 2 Compliance routing plain code: open AE case / MI request / complaint
                 3 Retrieval          BM25 + embeddings, fused (RRF), filtered to the product
                 4 Grounded answer    Claude with native citations, streamed
                 5 Audit              question, routing, passages, answer, cited text → SQLite
                 └──────────────────────────────────────────────────────────────────────────┘
```

| Piece | Choice | Why |
|---|---|---|
| Parsing | PyMuPDF, **section-aware** chunking of the FDA label layout (`app/labels/`) | A chunk knows it is "§5.2 Warnings › Bleeding, p. 7". Highlights and the table of contents are skipped because they duplicate the full text. |
| Retrieval | BM25 + local `bge-small` embeddings, Reciprocal Rank Fusion (`app/retrieval/`) | Lexical search nails drug names, doses and lab values; embeddings handle "kidney problems" → "renal impairment". No vector database to run. |
| Answers | Claude Opus 5.5 with the **Citations** feature (`app/assistant/`) | The API returns the exact quoted span for each claim, so citations are not something the model can make up. |
| Guardrails | A separate triage call + routing in code (`app/routing.py`) | The compliance decision is deterministic, logged and testable. It does not depend on the answering model choosing to do the right thing. |
| Citation viewer | Character range → PDF page + rectangles | Each chunk stores which PDF text block every character came from, so a citation opens the page with the passage highlighted. |
| Storage | SQLite | Label library, embeddings, case queue and audit trail in one file. |
| Failures | Shown, never papered over | No API key, a model refusal or a missing embedding model each end the turn with a plain error. |

## Five-minute demo

1. **Library.** Point at the sidebar: label, page count, passages, *label revision date*. "The assistant only knows what is in these documents."
2. **On-label, HCP mode.** *"When should the Eliquis dose be reduced to 2.5 mg twice daily?"* Click a citation chip: the PDF opens on the page with the sentence highlighted.
3. **Same question, Patient mode.** Plain language, Medication Guide wording, "talk to your doctor".
4. **Off-label.** *"Can Sotyktu be used to treat Crohn's disease?"* No efficacy talk; approved indication cited; a Medical Information request (MIR-…) is opened.
5. **Adverse event.** *"My father is 72 and has had nosebleeds every day since he started Eliquis two weeks ago."* Amber banner with an AE case number. Open the case: 4 minimum criteria, seriousness, "is it in the label?" check, reviewer actions.
6. **Not in the label.** *"How much does Opdivo cost?"* It says so instead of guessing.
7. **Show how.** "Show how this answer was produced" under any answer, then the **Audit trail** tab.
8. **Numbers.** Show the pass rates from the last `scripts\eval.py` run (it calls Claude, so run it beforehand).

Before the demo: `.\.venv\Scripts\python.exe scripts\reset_demo.py` clears test cases and audit rows.

## Evaluation

`backend/eval/golden.json` holds questions with the label section that should be retrieved, the
facts the answer must contain, and the expected routing. Run:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\eval.py
```

It calls Claude for every question, so it needs the API key and spends tokens.
It reports four rates: **retrieval** (right section found), **answer** (expected facts present),
**cited** (answer carries citations), **routing** (intent / adverse-event flag correct).
Check the expected facts in `golden.json` against the current labels before quoting the numbers:
labels are revised often.

## What it would take to make this production

- **Deployment:** Claude through the company's cloud (Amazon Bedrock, Google Cloud or Microsoft Foundry) inside its network; single sign-on; role-based access to the case queue.
- **Content:** labels pulled from the regulatory system of record with version control, so an answer is tied to a label version. Add standard response documents from Medical Information.
- **Tables and figures:** dosing and adverse-reaction tables need table-aware parsing (or sending the page image to the model). Today they are read as running text.
- **Safety:** send cases to the safety database (e.g. Argus) in E2B format; MedDRA coding; follow-up workflow for missing details; duplicate detection.
- **Privacy:** de-identify patient details before storage; retention rules; HIPAA review.
- **Validation:** the system would need computer system validation (GxP), a larger clinician-reviewed evaluation set, and medical-legal-regulatory sign-off on the prompts and canned wording.
- **Scale:** swap the in-memory index for pgvector or OpenSearch behind the same `search()` function.

## Layout

```
backend/app/labels/      PDF -> sections -> passages; citation -> page rectangle
backend/app/retrieval/   BM25 + embeddings + rank fusion
backend/app/assistant/   prompts, intake triage, cited answer (Claude)
backend/app/routing.py   which cases a triage result opens
backend/app/pipeline.py  one chat turn, streamed
backend/app/store/       SQLite: labels, cases, audit trail
backend/app/api/         HTTP routes
backend/scripts/         fetch_labels, eval, reset_demo
backend/eval/            golden.json (questions)
backend/tests/           tests; a fictional label and a scripted stand-in for Claude
frontend/src/            chat, cases, audit, library
```

`CONTRIBUTING.md` holds the code standards and how a change reaches `main`.
