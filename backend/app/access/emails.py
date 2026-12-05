"""The wording of each email the access flow sends."""
from urllib.parse import urlencode

from .. import config
from .model import AccessRequest
from .secrets import decision_token

PRODUCT = "MedInfo Copilot"


def code_email(request: AccessRequest, code: str, minutes_valid: int) -> tuple[str, str]:
    """(subject, text) carrying the code that proves the visitor owns the address."""
    return (f"{code} is your {PRODUCT} code",
            f"Hello {request.first_name},\n\n"
            f"Your verification code for {PRODUCT} is {code}. It is valid for {minutes_valid} minutes.\n\n"
            "If you did not ask for it, ignore this email.")


def _decision_link(request: AccessRequest, decision: str) -> str:
    query = urlencode({"token": decision_token(request.id), "decision": decision})
    return f"{config.PUBLIC_URL}/api/access/decide?{query}"


def owner_email(request: AccessRequest) -> tuple[str, str]:
    """(subject, text) asking the owner to approve or decline a verified request."""
    return (f"Access request: {request.full_name}, {request.company}",
            f"{request.full_name} asked for access to {PRODUCT}.\n\n"
            f"Email (verified): {request.email}\nCompany: {request.company}\n\n"
            f"Approve for {config.ACCESS_HOURS} hours and {config.QUESTIONS_PER_ACCESS} questions:\n"
            f"{_decision_link(request, 'approve')}\n\n"
            f"Decline:\n{_decision_link(request, 'decline')}\n\n"
            "Each link opens a page that asks you to confirm.")


def decision_email(request: AccessRequest) -> tuple[str, str]:
    """(subject, text) telling the visitor what the owner decided."""
    if request.status == "approved":
        return (f"Your {PRODUCT} access is open",
                f"Hello {request.first_name},\n\n"
                f"Your access is open for the next {config.ACCESS_HOURS} hours, for up to "
                f"{config.QUESTIONS_PER_ACCESS} questions.\n\n"
                f"Open {config.PUBLIC_URL} in the browser you used to ask for access.")
    return (f"Your {PRODUCT} access request",
            f"Hello {request.first_name},\n\nYour request for access was not approved this time.")
