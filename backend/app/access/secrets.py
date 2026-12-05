"""Codes, session tokens and signed links. Only hashes are stored, never the values themselves."""
import hashlib
import hmac
import secrets

from .. import config

CODE_DIGITS = 6
SESSION_TOKEN_BYTES = 32


class AccessNotConfigured(RuntimeError):
    """A required access setting is missing; the message names it."""


def _key() -> bytes:
    if not config.SECRET_KEY:
        raise AccessNotConfigured("MEDINFO_SECRET_KEY is not set in backend/.env.")
    return config.SECRET_KEY.encode()


def keyed_hash(value: str) -> str:
    """A hash only this server can reproduce, so a stolen database reveals no code or session."""
    return hmac.new(_key(), value.encode(), hashlib.sha256).hexdigest()


def matches(value: str, stored_hash: str) -> bool:
    """Compare in constant time, so the answer's timing leaks nothing about the hash."""
    return hmac.compare_digest(keyed_hash(value), stored_hash)


def new_code() -> str:
    """A six-digit code such as "042917"."""
    return f"{secrets.randbelow(10 ** CODE_DIGITS):0{CODE_DIGITS}d}"


def new_session_token() -> str:
    return secrets.token_urlsafe(SESSION_TOKEN_BYTES)


def decision_token(request_id: str) -> str:
    """The token inside the owner's approve and decline links: the request id plus its signature."""
    return f"{request_id}.{keyed_hash('decide:' + request_id)}"


def request_id_from(token: str) -> str | None:
    """The request a decision token is for, or None when the signature is wrong."""
    request_id, _, signature = token.partition(".")
    if request_id and hmac.compare_digest(signature, keyed_hash("decide:" + request_id)):
        return request_id
    return None
