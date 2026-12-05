"""Who is calling: route dependencies that admit a visitor with open access, or the owner."""
from fastapi import Cookie, HTTPException

from ..access import service
from ..access.model import AccessRequest, now

SESSION_COOKIE = "medinfo_session"


def current_visitor(medinfo_session: str | None = Cookie(default=None)) -> AccessRequest | None:
    """Whoever this browser is signed in as, whatever the state of their request."""
    return service.visitor_for_session(medinfo_session)


def visitor_with_access(medinfo_session: str | None = Cookie(default=None)) -> AccessRequest:
    """The signed-in visitor, only while their approved access window is open."""
    visitor = service.visitor_for_session(medinfo_session)
    if visitor is None:
        raise HTTPException(401, "Ask for access first.")
    if not visitor.access_is_open(now()):
        raise HTTPException(403, "Your access is not open. It may be waiting for approval or have expired.")
    return visitor


def owner(medinfo_session: str | None = Cookie(default=None)) -> AccessRequest:
    visitor = visitor_with_access(medinfo_session)
    if not visitor.is_owner:
        raise HTTPException(403, "Only the owner can do this.")
    return visitor


def conversation_prefix(visitor: AccessRequest) -> str:
    """What every conversation id of this visitor starts with. The owner sees everyone's."""
    return "" if visitor.is_owner else f"{visitor.id}:"
