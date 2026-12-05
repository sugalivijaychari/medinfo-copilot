"""The access flow: ask, prove the email with a code, wait for the owner, use the access.

    request_access -> verify_code -> (owner) decide -> visitor_for_session / use_question
"""
import re
from datetime import timedelta

from .. import config
from ..store import access as store
from . import emails, mail, secrets
from .model import AccessRequest, now

MINUTES_A_CODE_IS_VALID = 10
WRONG_CODES_ALLOWED = 5
REQUESTS_PER_EMAIL_PER_HOUR = 3
REQUESTS_FROM_EVERYONE_PER_DAY = 100  # protects the owner's inbox and the email quota
OWNER_ACCESS_DAYS = 30
LONGEST_FIELD = 120  # characters
# Something@something.something, with no spaces: enough to catch typing mistakes. The code
# sent to the address is what actually proves it.
EMAIL_SHAPE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class AccessRefused(Exception):
    """The step cannot go ahead; the message is safe to show the visitor."""


def _cleaned(value: str, name: str) -> str:
    value = " ".join(value.split())
    if not value or len(value) > LONGEST_FIELD:
        raise AccessRefused(f"Please enter your {name}.")
    return value


def request_access(first_name: str, last_name: str, email: str, company: str) -> AccessRequest:
    """Record the request and email a code to the address."""
    email = email.strip().lower()
    if not EMAIL_SHAPE.match(email) or len(email) > LONGEST_FIELD:
        raise AccessRefused("Please enter a valid email address.")
    fields = [_cleaned(first_name, "first name"), _cleaned(last_name, "last name"),
              email, _cleaned(company, "company")]
    if store.count_since(now() - timedelta(hours=1), email) >= REQUESTS_PER_EMAIL_PER_HOUR:
        raise AccessRefused("Too many codes were sent to this address. Try again in an hour.")
    if store.count_since(now() - timedelta(days=1)) >= REQUESTS_FROM_EVERYONE_PER_DAY:
        raise AccessRefused("Too many requests today. Please try again tomorrow.")
    code = secrets.new_code()
    expires = now() + timedelta(minutes=MINUTES_A_CODE_IS_VALID)
    request = store.add(*fields, secrets.keyed_hash(code), expires)
    mail.send(email, *emails.code_email(request, code, MINUTES_A_CODE_IS_VALID))
    return request


def _check_code(request: AccessRequest | None, code: str) -> AccessRequest:
    if request is None or request.status != "unverified":
        raise AccessRefused("This request cannot be verified. Please start again.")
    if request.code_expires_at is None or now() > request.code_expires_at:
        raise AccessRefused("The code has expired. Please start again.")
    if request.code_attempts >= WRONG_CODES_ALLOWED:
        raise AccessRefused("Too many wrong codes. Please start again.")
    if not secrets.matches(code.strip(), store.code_hash(request.id)):
        store.add_wrong_attempt(request.id)
        raise AccessRefused("That code is not right.")
    return request


def verify_code(request_id: str, code: str) -> tuple[AccessRequest, str]:
    """Accept the code. Returns the request and a session token for the visitor's browser.

    The owner's own address is approved on the spot. Anyone else becomes pending, and the
    owner is emailed the approve and decline links.
    """
    request = _check_code(store.get(request_id), code)
    token = secrets.new_session_token()
    changes: dict[str, object] = {"session_hash": secrets.keyed_hash(token), "code_hash": ""}
    if request.email == config.OWNER_EMAIL:
        changes |= {"status": "approved", "is_owner": 1,
                    "access_expires_at": now() + timedelta(days=OWNER_ACCESS_DAYS)}
    else:
        changes["status"] = "pending"
    verified = store.update(request.id, **changes)
    if not verified.is_owner:
        mail.send(config.OWNER_EMAIL, *emails.owner_email(verified))
    return verified, token


def request_for_decision(token: str) -> AccessRequest | None:
    """The request a link from the owner's email points at, if the link is genuine."""
    request_id = secrets.request_id_from(token)
    return store.get(request_id) if request_id else None


def decide(token: str, approve: bool) -> AccessRequest:
    """Apply the owner's decision once, and tell the visitor. A second click changes nothing."""
    request = request_for_decision(token)
    if request is None:
        raise AccessRefused("This link is not valid.")
    if request.status != "pending":
        return request
    if approve:
        decided = store.update(request.id, status="approved",
                               access_expires_at=now() + timedelta(hours=config.ACCESS_HOURS))
    else:
        decided = store.update(request.id, status="declined")
    mail.send(decided.email, *emails.decision_email(decided))
    return decided


def visitor_for_session(token: str | None) -> AccessRequest | None:
    return store.by_session(secrets.keyed_hash(token)) if token else None


def sign_out(token: str | None) -> None:
    visitor = visitor_for_session(token)
    if visitor:
        store.update(visitor.id, session_hash="")


def use_question(visitor: AccessRequest) -> None:
    """Count one question against the visitor's allowance, or refuse when none are left."""
    if not store.count_question(visitor.id, config.QUESTIONS_PER_ACCESS):
        raise AccessRefused(f"You have used all {config.QUESTIONS_PER_ACCESS} questions of this access.")
