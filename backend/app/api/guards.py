"""Who is calling: route dependencies that admit a visitor with open access, or the owner."""
from typing import Any

from fastapi import Depends, HTTPException, Request
from fastapi.security import APIKeyCookie

from ..access import service
from ..access.model import AccessRequest, now
from .schemas.common import problem

SESSION_COOKIE = "medinfo_session"
ASK_FIRST = "Ask for access first."
ACCESS_NOT_OPEN = "Your access is not open. It may be waiting for approval or have expired."
OWNER_ONLY = "Only the owner can do this."

# Declared as a security scheme, so the API reference marks every route that needs the cookie.
session_cookie = APIKeyCookie(
    name=SESSION_COOKIE, scheme_name="SessionCookie", auto_error=False,
    description="Set by `POST /api/access/verify` once the emailed code is accepted. It is HttpOnly, so "
                "page scripts never see it; the browser sends it by itself.")

# What a route behind `visitor_with_access` can answer besides its own replies.
NEEDS_ACCESS: dict[int | str, dict[str, Any]] = {
    401: problem("Nobody is signed in from this browser.", ASK_FIRST),
    403: problem("Signed in, but access is not open: it is waiting for approval, was declined or has "
                 "expired.", ACCESS_NOT_OPEN),
}
# The same for a route behind `owner`.
NEEDS_THE_OWNER: dict[int | str, dict[str, Any]] = {
    401: NEEDS_ACCESS[401],
    403: problem("Access is not open, or the caller is not the owner.", OWNER_ONLY),
}


def current_visitor(request: Request) -> AccessRequest | None:
    """Whoever this browser is signed in as, whatever the state of their request.

    The cookie is read from the request itself, not declared as a parameter: these routes
    answer with or without it, and a declared parameter would be documented as required.
    """
    return service.visitor_for_session(request.cookies.get(SESSION_COOKIE))


def visitor_with_access(token: str | None = Depends(session_cookie)) -> AccessRequest:
    """The signed-in visitor, only while their approved access window is open."""
    visitor = service.visitor_for_session(token)
    if visitor is None:
        raise HTTPException(401, ASK_FIRST)
    if not visitor.access_is_open(now()):
        raise HTTPException(403, ACCESS_NOT_OPEN)
    return visitor


def owner(visitor: AccessRequest = Depends(visitor_with_access)) -> AccessRequest:
    if not visitor.is_owner:
        raise HTTPException(403, OWNER_ONLY)
    return visitor


def conversation_prefix(visitor: AccessRequest) -> str:
    """What every conversation id of this visitor starts with. The owner sees everyone's."""
    return "" if visitor.is_owner else f"{visitor.id}:"
