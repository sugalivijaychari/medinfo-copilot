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

The product sits behind a landing page. A visitor gives their name, email and company, proves
the email with a code, and waits; the owner gets an email with Approve and Decline links.
Approval opens access for 24 hours and 30 questions, and each visitor sees only their own
chats, cases and audit entries.

> Demonstration project. Not affiliated with or endorsed by any manufacturer. Not medical advice.
> Use public labels and synthetic patient details only.

## Run it

Prerequisites: Python 3.12, Node 20+.

```sh
./setup.sh                  # once: Python environment, packages, backend/.env
                            # then put your Anthropic API key in backend/.env
./run.sh fetch_labels       # download eleven public labels (about 14 MB) and index them
./start.sh                  # the API and the interface; Ctrl+C stops both
```

Open http://localhost:5173. The scripts are bash: on Windows run them in Git Bash.
Labels can also be added with **Upload a label PDF** on the **Label library** screen. The
server streams each step back (reading, embedding with a count of passages, indexing), so a
long label shows its progress instead of waiting in silence; on the small server that takes
a few minutes.

The assistant needs the API key. Without it, or when the model declines or fails, the chat
shows an error that says why. Nothing stands in for a real answer.

## The landing page

The page at `/` explains the product before anyone has access: a picture of a cited answer
with the label page beside it, the five steps of a turn, how routing keeps the compliance
decisions in code, the screens of the workspace, the API, and common questions. The access
card sits in the opening section, and every **Request access** button brings it into view.
The label and passage counts are read from `/api/health`, and the drug facts the picture
shows are quoted from the ELIQUIS label, section 2.1, page 2. Each section is one file in
`frontend/src/landing/`.

## The presentation

The site carries its own 15-slide walkthrough of the product and how it is built, at
`#/deck` (the **Presentation** link in the page header). It needs no access and calls no
API. Each slide makes one point: the title states it and a diagram shows it. What the
presenter says beyond that is in the speaker notes, which `N` opens under the slide.
Arrow keys or a click move through it, `F` goes full screen, and `#/deck/7` opens on
slide 7.

The slides live in `frontend/src/deck/slides/`, one file each. The notes are in
`frontend/src/deck/notes.ts`, the boxes and arrows the diagrams are drawn from in
`frontend/src/deck/diagram/`, and the figures the slides quote in `frontend/src/deck/facts.ts`.

## The API reference

Every route is documented at `/api/docs` (Swagger UI), linked as **API reference** from the
landing page, the sidebar, the Overview screen and the last slide. The page is open to anyone
and is generated from the code: a route's summary, description, request and response shapes
and error replies are written beside it in `backend/app/api/`, with the shapes in
`backend/app/api/schemas/`. The same document is at `/api/openapi.json` for tools.

Reading the reference needs no access. Calling a route marked with a padlock does: sign in
on the site, and *Try it out* then works from the same browser, because the session cookie
travels with the call. Those calls are real: asking the assistant uses one of your questions.

## Access on your own machine

`./setup.sh` creates `backend/.env` from the example. Set `MEDINFO_OWNER_EMAIL` and
`MEDINFO_SECRET_KEY` in it. With `MEDINFO_EMAIL_DELIVERY=log`, emails are not sent: each one
(the code, the approval links) appears in the API's output, which is how to sign in locally.
Asking for access with the owner's address lets you in as soon as the code is entered.

## Deploying

`docs/aws-deployment.md` walks through putting it on AWS with Terraform: CloudFront and S3 for
the interface, the API on one EC2 server or as a Lambda function with Aurora DSQL, SES for
email. `./deploy.sh` releases a change.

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
| Storage | SQLite, or Aurora DSQL on AWS | Label library, embeddings, case queue and audit trail in one file on a laptop; on Lambda the same tables in Aurora DSQL and the PDFs in S3. |
| Failures | Shown, never papered over | No API key, a model refusal or a missing embedding model each end the turn with a plain error. |

## Five-minute demo

1. **Library.** Open **Label library**: label, page count, passages, *label revision date*. "The assistant only knows what is in these documents."
2. **On-label, HCP mode.** *"When should the Eliquis dose be reduced to 2.5 mg twice daily?"* Click a citation chip: the PDF opens on the page with the sentence highlighted.
3. **Same question, Patient mode.** Plain language, Medication Guide wording, "talk to your doctor".
4. **Off-label.** *"Can Sotyktu be used to treat Crohn's disease?"* No efficacy talk; approved indication cited; a Medical Information request (MIR-…) is opened.
5. **Adverse event.** *"My father is 72 and has had nosebleeds every day since he started Eliquis two weeks ago."* Amber banner with an AE case number. Open the case: 4 minimum criteria, seriousness, "is it in the label?" check, reviewer actions.
6. **Not in the label.** *"How much does Opdivo cost?"* It says so instead of guessing.
7. **Show how.** "Show how this answer was produced" under any answer, then the **Audit trail** screen.
8. **Numbers.** The **Overview** screen counts what was asked during the demo and what became of each message. For answer quality, show the pass rates from the last `./run.sh eval` run (it calls Claude, so run it beforehand).
9. **The API.** **API reference** in the sidebar opens every route with its description, shapes and error replies.

Before the demo: `./run.sh reset_demo` clears test cases and audit rows.

## Evaluation

`backend/eval/golden.json` holds questions with the label section that should be retrieved, the
facts the answer must contain, and the expected routing. A question is asked as a healthcare
professional unless its entry says `"audience": "patient"`. Run:

```sh
./run.sh eval
```

It calls Claude for every question, so it needs the API key and spends tokens.
It reports up to five rates: **retrieval** (right section found), **answer** (expected facts present),
**cited** (answer carries citations), **routing** (intent / adverse-event flag correct), and
**figures** (every number in the answer appears in a retrieved passage or the question, so none was
converted or calculated; for entries with `"expect_label_figures": true`).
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
backend/app/store/       SQLite or Aurora DSQL: labels, cases, audit trail, access requests; PDFs
backend/app/access/      the access flow: codes, signed links, emails, sessions
backend/app/overview.py  the counts on the Overview screen
backend/app/api/         HTTP routes; schemas/ holds the shapes the API reference shows
backend/scripts/         fetch_labels, eval, reset_demo
setup.sh start.sh run.sh install, start both halves, run a backend command
backend/eval/            golden.json (questions)
backend/tests/           tests; a fictional label and a scripted stand-in for Claude
frontend/src/            landing (the public page), access (the access card), shell (sidebar),
                         overview, chat, cases, audit, library, ui (parts the screens share),
                         deck (the slides)
infra/                   Terraform for AWS; docs/aws-deployment.md is the walkthrough
```

`CONTRIBUTING.md` holds the code standards and how a change reaches `main`.
