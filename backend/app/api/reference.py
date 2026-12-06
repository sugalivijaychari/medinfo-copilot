"""The API reference: what it says about the API as a whole, and where it is served.

The reference itself is generated from the routes and their models, so it cannot fall behind
the code. This file holds only what no single route can say.
"""
from typing import Any

from fastapi import FastAPI
from fastapi.routing import APIRoute

from .. import config
from .guards import SESSION_COOKIE
from .streaming import SECONDS_BETWEEN_KEEP_ALIVES

TITLE = "MedInfo Copilot API"
VERSION = "0.1.0"
SUMMARY = "Answers from FDA-approved drug labels with citations, a review queue, and an audit trail."
# Under /api so that the same address works on a laptop and behind the CDN, which sends only
# /api/* to this server.
REFERENCE_PATH = "/api/docs"
SCHEMA_PATH = "/api/openapi.json"
# Anyone may read these. They describe the routes and hold no data.
OPEN_TO_ANYONE = (REFERENCE_PATH, SCHEMA_PATH)
STREAM_MEDIA_TYPE = "text/event-stream"

DESCRIPTION = f"""
The HTTP interface behind MedInfo Copilot: a medical-information assistant that answers only
from FDA-approved drug labels, shows the label text behind every claim, and hands off-label
questions and side-effect reports to people.

## Signing in

Access is given to a browser, not to a key. Ask for it on the landing page, enter the code that
is emailed to you, and wait for the owner to approve. From then on the server knows the browser
by its `{SESSION_COOKIE}` cookie. A visitor's access stays open for {config.ACCESS_HOURS} hours and
{config.QUESTIONS_PER_ACCESS} questions.

A route with a padlock needs that cookie. Without it the answer is `401`; with it, but without
open access, `403`. The check is made on the server for every call.

**Trying a route here.** This page comes from the same address as the API, so your browser
sends the cookie by itself: sign in on the site, come back, and use *Try it out*. The calls are
real. Asking the assistant uses one of your questions, and updating a case changes it.

## One chat turn

`POST /api/chat` runs a fixed sequence of steps and reports each as a server-sent event.

| Step | What happens | Events |
|---|---|---|
| Screen | The message is classified and any safety information extracted | `status`, `triage` |
| Route | Code opens a case for each obligation the message creates | `case` |
| Retrieve | Search finds the label passages the answer may use | `status`, `sources` |
| Answer | The answer is written from those passages only | `status`, `block`, `text`, `citation` |
| Record | The whole turn is written to the audit trail | `done` |

While a step runs quiet, such as the model thinking before it writes, a comment line,
`: still working`, comes every {SECONDS_BETWEEN_KEEP_ALIVES} seconds, so that nothing between
the browser and the server closes the connection as idle. Readers of server-sent events skip
comment lines.

## Adding a label

`POST /api/documents` checks the file's size and type, then streams its work the same way,
because a long label can take minutes to index on a small server.

| Step | What happens | Events |
|---|---|---|
| Read | The PDF is cut into passages by label section | `progress` (`reading`) |
| Embed | Each passage becomes a vector for search by meaning | `progress` (`embedding`, after each batch) |
| Index | The passages are stored and search is rebuilt | `progress` (`indexing`), then `label` |

A label that cannot be added, such as a scan with no text, ends the stream with an `error`
that says why.

## Errors

Every refused or failed call answers with the same body, `{{"detail": "the reason"}}`, worded so
it can be shown to the person using the interface. The one exception is a call that fails
validation (`422`): there `detail` is a list that names each field at fault.

| Status | Meaning |
|---|---|
| `400` | The call was understood and refused; `detail` says why |
| `401` | Nobody is signed in from this browser |
| `403` | Signed in, but access is not open, or the route is the owner's alone |
| `404` | No such case or label, or it belongs to another visitor |
| `413`, `415` | An uploaded file is too large, or is not a PDF |
| `422` | A field is missing or malformed |
| `429` | Every question of this access has been used |
| `503` | An email could not be sent; the call can be repeated |

## Who sees what

A visitor sees the cases and audit entries of their own conversations only. The owner sees
everyone's. The label library is shared.
"""

TAGS = [
    {"name": "Access", "description": "Asking for access, proving an email address, the owner's decision, "
                                      "and signing out. These work without open access."},
    {"name": "Chat", "description": "One message in, a stream of events out."},
    {"name": "Review queue", "description": "Cases that code routed to a person: adverse events for Drug "
                                            "Safety, off-label questions for Medical Information, and "
                                            "product quality complaints."},
    {"name": "Audit trail", "description": "What was asked, how it was handled and what was answered, one "
                                           "entry per turn."},
    {"name": "Labels", "description": "The library of prescribing-information PDFs that answers are drawn "
                                      "from, and where a quote sits on a page."},
    {"name": "Service", "description": "Whether the API is up, and a summary of what it has done."},
]


def operation_id(route: APIRoute) -> str:
    """Name each operation after its function, so generated clients get `list_cases`, not a path."""
    return route.name


def describe_stream(responses: dict[str, Any]) -> None:
    """Say that a stream carries events of the documented shapes, not one long string.

    FastAPI describes any body that is not JSON as `"type": "string"`, and merges the event
    models in beside it. A schema cannot be both, so the string is taken out.
    """
    for response in responses.values():
        schema = response.get("content", {}).get(STREAM_MEDIA_TYPE, {}).get("schema", {})
        if "oneOf" in schema:
            schema.pop("type", None)


def tidy(document: dict[str, Any]) -> dict[str, Any]:
    """The generated document with its streams described and each operation's replies in
    order of status code, the order a reader looks them up in."""
    for path in document["paths"].values():
        for operation in path.values():
            describe_stream(operation["responses"])
            operation["responses"] = dict(sorted(operation["responses"].items()))
    return document


def serve_reference(app: FastAPI) -> None:
    """Have the application hand out the completed document; FastAPI builds it once and keeps it."""
    build = app.openapi

    def complete_document() -> dict[str, Any]:
        return tidy(build())

    app.openapi = complete_document  # type: ignore[method-assign]
