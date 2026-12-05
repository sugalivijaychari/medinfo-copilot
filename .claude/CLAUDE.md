# Working in this repository

This repository is MedInfo Copilot: a medical-information assistant that answers only from
FDA-approved drug labels and routes off-label questions and side-effect reports to people.
`README.md` says how it works and how to run it; `CONTRIBUTING.md` holds the code standards.
Read both before changing code.

## Rules that always apply

- **Medical facts come from the labels only.** Never write a dose, indication, warning or any
  other drug fact from memory into code, prompts, tests or `backend/eval/golden.json`. A fact
  in the golden questions is checked against the current label PDF first. If a label does not
  say it, it does not go in.
- **No artificial fallbacks and no hardcoded results.** When the assistant cannot answer (no
  API key, the model declines, a model fails to load), the user sees an error that says why.
  Nothing stands in for a real answer, a real classification or a real search result. Test
  doubles live in `backend/tests/` only.
- **Compliance routing stays in code.** Opening an adverse event case or a Medical Information
  request is decided in `backend/app/routing.py` from the triage result, never left to the
  answering model.
- **`main` changes only through a pull request that I merge.** Never push to `main`, never
  merge a pull request, never force-push any branch.
- **Commits are mine.** Plain messages in the first person, one logical change per commit.
  No co-author trailers, no "generated with" lines, and no assistant or tool names in
  commit messages, branch names, pull request titles, descriptions or comments. After
  opening or editing a pull request, read its description back and delete any credit line
  or session link that was added to it.
- **Private material stays out of git**: API keys, `.env`, the database (it holds chat
  questions and cases), downloaded label PDFs, and anything about a real patient. Demo and
  test messages use invented people only.
- **Secrets never enter git or Terraform variables.** The Anthropic key lives in SSM Parameter
  Store, put there by hand. `infra/terraform.tfvars` and the state files stay local. My email
  address is a setting, never written in code or docs.
- **Access is checked on the server.** Every route except the landing page's own and the API
  reference (`/api/docs`, which describes the routes and holds no data) needs open access
  (`backend/app/api/guards.py`); hiding a button in the interface is never the check.
- **Brand-neutral.** No manufacturer logos, colours or names in the interface.

## Kinds of work

| Work | Where it goes |
|---|---|
| Code, prompts, tests, docs | A branch and a pull request against `main`. I review and merge it. |
| Adding a product label | Follow the `add-label` skill. The PDF stays out of git; new golden questions go through a pull request. |
| Measuring answer quality | Follow the `run-evaluation` skill. It spends API tokens, so it runs only when I ask. |

## Commands

Bash scripts in the repository root (Git Bash on Windows). No PowerShell scripts.

```sh
./setup.sh                        # once: environment, packages, backend/.env
./start.sh                        # the API and the interface; Ctrl+C stops both
./run.sh test                     # tests; no network, no API key
./run.sh fetch_labels [name ...]  # download public labels and index them
./run.sh eval [id-part ...]       # golden questions through Claude (spends tokens)
./run.sh reset_demo               # clear cases and the audit trail before a demo
./deploy.sh [api|site|labels|logs]  # release to AWS (docs/aws-deployment.md)
(cd frontend && npm run build)    # type-check and build the interface
```
