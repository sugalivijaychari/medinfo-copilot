"""The Anthropic client, and turning its failures into messages a user can act on."""
import anthropic

from .. import config

_client: anthropic.AsyncAnthropic | None = None


class AssistantUnavailable(RuntimeError):
    """The assistant cannot answer this turn; the message says why in plain words."""


def client() -> anthropic.AsyncAnthropic:
    """The shared client. Without an API key there is no assistant: say so, do not improvise."""
    global _client
    if not config.api_key_configured():
        raise AssistantUnavailable(
            "No Anthropic API key is configured. Add ANTHROPIC_API_KEY to backend/.env and restart the API.")
    if _client is None:
        _client = anthropic.AsyncAnthropic()
    return _client


def explain(error: Exception) -> str:
    """One sentence for the chat window. The most specific error class is checked first."""
    if isinstance(error, AssistantUnavailable):
        return str(error)
    if isinstance(error, anthropic.AuthenticationError):
        return "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY in backend/.env."
    if isinstance(error, anthropic.PermissionDeniedError):
        return "This API key is not permitted to use the configured model or feature."
    if isinstance(error, anthropic.NotFoundError):
        return f"Model '{config.MODEL}' was not found. Check MEDINFO_MODEL in backend/.env."
    if isinstance(error, anthropic.RateLimitError):
        return "Rate limited by the Anthropic API. Wait a few seconds and try again."
    if isinstance(error, anthropic.BadRequestError):
        return f"The Anthropic API rejected the request: {error.message}"
    if isinstance(error, anthropic.APIStatusError):
        return f"Anthropic API error ({error.status_code}). Try again shortly."
    if isinstance(error, anthropic.APIConnectionError):
        return "Could not reach the Anthropic API. Check the network connection."
    return f"Unexpected error: {type(error).__name__}: {error}"
