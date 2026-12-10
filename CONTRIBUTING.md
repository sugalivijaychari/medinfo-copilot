# Working on this repository

## How a change reaches main

Nothing is pushed to `main` directly. Each change is made on its own branch, opened as a
pull request, checked by CI, and merged only after I have reviewed it.

One logical change per commit, with a message that says what changed and why.

## Where code goes

| Folder | What belongs there |
|---|---|
| `backend/scripts/` | The commands. Each file reads its arguments, calls the package and prints. |
| `backend/app/labels/` | A label PDF in, section-aware passages out; and from a citation back to its place on the page. |
| `backend/app/retrieval/` | Search over the stored passages: BM25, embeddings and their fusion. |
| `backend/app/assistant/` | Everything that talks to Claude: the prompts, intake triage, the cited answer. |
| `backend/app/routing.py` | Compliance routing: which cases a triage result opens. Plain code, no model. |
| `backend/app/pipeline.py` | One chat turn as a fixed sequence of steps. |
| `backend/app/store/` | The tables (SQLite on a laptop, Aurora DSQL on AWS) and the label PDFs (a folder, or S3). Statements are written once, with `?` placeholders, for both. |
| `backend/app/access/` | Who may use the product: the request, the emailed code, the owner's decision, the session. |
| `backend/app/overview.py` | The counts on the Overview screen, worked out from audit entries and cases by plain functions. |
| `backend/app/api/` | HTTP routes. They validate input, check access (`guards.py`) and call the modules above. The shapes they take and return are in `schemas/`; `reference.py` assembles the page at `/api/docs`. |
| `backend/app/evaluation/` | Scoring a chat turn against a golden question. |
| `backend/eval/golden.json` | Evaluation questions. Every expected fact is copied from a label. |
| `backend/tests/` | Tests, and the only place a stand-in for Claude may live. |
| `frontend/src/<feature>/` | One folder per screen: `access` (the access card), `overview`, `chat`, `cases`, `audit`, `library`. `shell/` is the sidebar around them, and `ui/` holds the parts more than one screen uses, so a status or an outcome has one name and one colour everywhere. |
| `frontend/src/landing/` | The public page: one file per section, each built from `Section` and `SectionHeading`. Its pictures reuse the screens' own names and colours. A number on it comes from `/api/health` and is left out when the service does not answer, and a drug fact on it is quoted from the label with its section and page, in `example.ts`, as on the slides. |
| `frontend/src/deck/` | The public presentation: one file per slide in `slides/`. A slide's title states one point and a diagram shows it (the parts are in `diagram/`); what is said aloud goes in `notes.ts`, and a figure a slide quotes in `facts.ts`. A drug fact on a slide is quoted from the label, with its section and page. |
| `infra/` | Terraform: one file per concern (`function.tf`, `cdn.tf`, `email.tf`, ...), each resource with a comment that says why it exists. |

Code never contains a medical fact. Facts live in the labels, and for the evaluation in
`golden.json` with the label section they came from.

## Code standards

The code is written to be read by a person who has not seen it before.

**Small files, small functions**

- A Python file stays under about **200 lines**. When one grows past that, it is doing more
  than one job: split it. CI prints a warning for any file over the guideline.
- A function stays under about **40 lines** and does one thing. If it needs a comment to
  separate its steps, those steps are functions.
- A Python line stays within **110 characters**.
- A TypeScript file holds one component or one hook and stays under about **200 lines**.
  Tailwind class strings may run long; logic may not.

**Names that explain themselves**

- Functions are named for what they do (`find_body_start`, `open_cases`), values for what
  they hold (`passages_for_indexing`, `sentences_missed`).
- No abbreviations and no single letters, except a loop counter in a very short loop.
- A number or pattern that means something gets a name and a comment that says what it
  means: `SHORTEST_TERM_MATCHED = 4`, not a bare `4`.

**Functions over state**

- A function takes what it needs as arguments and returns its result. It does not reach
  into globals or change its inputs.
- Data that travels together is a small dataclass with named fields (`Passage`, `Chunk`,
  `RankedPassage`), not a tuple or a dictionary built on the spot.
- Reading PDFs, the database, the network and Claude happen at the edges: `store/`,
  `assistant/`, `labels/blocks.py`, `labels/locate.py`, `api/` and `scripts/`. The code in
  between only transforms data, so it can be read and tested without touching a file.

**Regular expressions**

A pattern is a named constant with a comment in words.

**Comments and docstrings**

- Every module starts with one line that says what it is for.
- A docstring says what a function is for when the name does not already say it. An
  example in the docstring is better than a description, and CI runs the examples.
- A comment explains why, never what the next line does.

**The API documents itself**

- A route declares what it returns (`response_model`), a summary of a few words, a
  description of what it does and for whom, and every error reply it can give (`problem()`
  in `api/schemas/common.py`). `tests/test_reference.py` fails when one of these is missing,
  and when a route that needs access is not marked so.
- A field's description says what the value means, not its type. Examples use invented
  people and the fictional label from the tests.
- A description written for the reference goes on a model in `api/schemas/`, never on one
  that is sent to Claude: `assistant/triage.py` is part of the prompt, and changing it
  changes the answers.

**No fallbacks that hide a failure**

When something the answer depends on is missing or fails (the API key, the model, the
embedding model), the code raises and the user sees why. It never substitutes a canned
answer, a keyword guess or a weaker method without being asked to.

**Dependencies**

The standard library first. A new package needs a reason, goes in `requirements.txt` or
`package.json`, and is mentioned in the pull request.

## Before opening a pull request

```sh
./run.sh test
(cd frontend && npm run build)
```

Both must pass. A change to prompts, retrieval or label parsing also says in the pull
request what `./run.sh eval` showed before and after.
