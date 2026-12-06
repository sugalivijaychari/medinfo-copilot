"""Routes for the chat stream, the case queue and the audit trail."""
from fastapi import APIRouter, Depends, HTTPException, Path, Query

from .. import config, pipeline
from ..access import service
from ..access.model import AccessRequest
from ..store import audit, cases
from .guards import NEEDS_ACCESS, conversation_prefix, visitor_with_access
from .schemas.audit import AuditEntry
from .schemas.cases import Case, CaseUpdate
from .schemas.chat import ChatRequest
from .schemas.common import problem
from .schemas.stream import ChatEvent, EventStream
from .streaming import SECONDS_BETWEEN_KEEP_ALIVES, kept_alive

router = APIRouter(prefix="/api", responses=NEEDS_ACCESS)
MOST_AUDIT_ROWS = 500
OUT_OF_QUESTIONS = f"You have used all {config.QUESTIONS_PER_ACCESS} questions of this access."
UNKNOWN_CASE = problem("No case has this id, or it belongs to another visitor.", "Unknown case.")
STREAM = ("A stream of server-sent events. Each is `event: <name>`, then `data: <JSON>`, then a blank "
          "line; the schema pairs every event name with the JSON it carries. They arrive in this order: "
          "`status` and `triage`, a `case` for each case opened, `status` and `sources`, `status` and "
          "then `block`, `text` and `citation` as the answer is written, and `done`. When a step fails, "
          "an `error` takes the place of everything that would have followed, and `done` still comes last. "
          f"A step that runs quiet for {SECONDS_BETWEEN_KEEP_ALIVES} seconds, such as the model thinking "
          "before it writes, sends a comment line, `: still working`, so the connection is never silent "
          "for long.")


@router.post("/chat", tags=["Chat"], summary="Ask the assistant", response_class=EventStream,
             responses={200: {"model": ChatEvent, "description": STREAM},
                        429: problem("Every question of this access has been used.", OUT_OF_QUESTIONS)})
async def chat(request: ChatRequest, visitor: AccessRequest = Depends(visitor_with_access)):
    """Runs one chat turn as a fixed sequence of steps and streams the result.

    1. **Screen.** The message is classified, and any safety information in it is extracted.
    2. **Route.** Code, not the model, opens a case for each obligation the message creates: an
       adverse event, an off-label question, a product quality complaint.
    3. **Retrieve.** Search finds the label passages the answer may use.
    4. **Answer.** The answer is written from those passages only, and each claim carries the
       label text it rests on.
    5. **Record.** The whole turn is written to the audit trail, whether it succeeded or not.

    A turn counts as one question against the visitor's allowance; the owner has no limit.
    Nothing stands in for an answer: if the model cannot be reached or declines, the stream
    carries an `error` event that says why.
    """
    try:
        service.use_question(visitor)
    except service.AccessRefused as refusal:
        raise HTTPException(429, str(refusal)) from refusal
    history = [turn.model_dump() for turn in request.history]
    # The visitor's id leads the conversation id, which is what keeps visitors' cases and
    # audit entries apart.
    conversation = f"{visitor.id}:{request.conversation_id}"
    events = pipeline.run_chat(request.message.strip(), history, request.audience, conversation)
    # "X-Accel-Buffering: no" keeps a reverse proxy from holding the stream back.
    return EventStream(kept_alive(events), headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/cases", tags=["Review queue"], summary="List the cases", response_model=list[Case],
            response_description="The cases, newest first.")
def list_cases(visitor: AccessRequest = Depends(visitor_with_access)):
    """The items routed to people, newest first. A visitor gets the cases of their own
    conversations; the owner gets everyone's.
    """
    return cases.list_cases(conversation_prefix(visitor))


@router.patch("/cases/{case_id}", tags=["Review queue"], summary="Update a case", response_model=Case,
              response_description="The case after the change.", responses={404: UNKNOWN_CASE})
def update_case(update: CaseUpdate,
                case_id: str = Path(description="The case's `id`.", examples=["AE-20261206-0003"]),
                visitor: AccessRequest = Depends(visitor_with_access)):
    """Moves a case along its review (`new`, `in_review`, `submitted`, `closed`) or saves the
    reviewer's notes. Submitting is simulated: nothing is sent to a safety database.
    """
    case = cases.get_case(case_id)
    if not case or not case["conversation_id"].startswith(conversation_prefix(visitor)):
        raise HTTPException(404, "Unknown case.")
    return cases.update_case(case_id, update.status, update.reviewer_notes)


@router.get("/audit", tags=["Audit trail"], summary="List the audit entries",
            response_model=list[AuditEntry], response_description="The entries, newest first.")
def list_audit(
        limit: int = Query(100, description=f"How many entries to return. Values outside 1 to "
                                            f"{MOST_AUDIT_ROWS} are brought into that range."),
        visitor: AccessRequest = Depends(visitor_with_access)):
    """One entry per chat turn, newest first: the question, how it was classified, the passages
    retrieved, the answer and the exact text each claim cites. A visitor gets their own turns;
    the owner gets everyone's.
    """
    entries = audit.list_entries(min(max(limit, 1), MOST_AUDIT_ROWS), conversation_prefix(visitor))
    # A turn that failed before triage finished recorded an empty object; the API says null.
    return [{**entry, "triage": entry["triage"] or None} for entry in entries]
