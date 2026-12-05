---
name: run-evaluation
description: Run MedInfo Copilot's golden questions through the real assistant and explain every failure. Use when asked to evaluate, measure answer quality, check routing accuracy, or after a change to prompts, retrieval or label parsing. Spends Anthropic API tokens, so it runs only when Vijay asks for it.
argument-hint: [part of a question id, e.g. eliquis]
---

# Run the evaluation

The request: $ARGUMENTS

## Rules that do not bend

1. **It costs money.** About two requests per question. Run it only when asked, and say how
   many questions will run before starting.
2. **A failing check is investigated, not silenced.** Never loosen a golden entry to make it
   pass. An expected fact changes only when the current label PDF shows the old one is wrong,
   and the report quotes the label.
3. **No stand-ins.** Without an API key the script stops. Do not replace the model.

## Steps

1. From the repository root: `./run.sh eval $ARGUMENTS`.
2. Read `eval/report.json` for every row with a failed check and sort each failure into one of:

   | Failure | Usually means | Look at |
   |---|---|---|
   | `retrieval` | The right section was not among the passages | `retrieved sections` in the output; the search query triage wrote; `app/retrieval/` |
   | `answer` with retrieval passing | The fact sits in a table read as running text, or the expected wording differs from the label | The passage text; the label page |
   | `cited` | An answer without citations | Whether any passage was attached; the answer prompt |
   | `routing` | Triage chose another intent or missed an event | The triage rationale; the triage prompt |

3. Report the four pass rates, then each failure in two lines: what happened and the cause.
   Propose fixes; change code only if asked, on a branch with a pull request.
