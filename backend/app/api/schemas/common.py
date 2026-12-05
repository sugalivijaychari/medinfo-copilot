"""Shapes every route shares: a timestamp, the error body, and how an error reply is documented."""
from typing import Annotated, Any

from pydantic import BaseModel, Field

# Times are ISO 8601 in UTC and travel as text, exactly as they are stored.
Timestamp = Annotated[str, Field(json_schema_extra={"format": "date-time"},
                                 examples=["2026-12-06T09:30:00+00:00"])]


class Problem(BaseModel):
    """The body of every refused or failed request, whatever its status code."""

    detail: str = Field(description="The reason, worded so it can be shown to whoever is using the page.")


def problem(description: str, example: str) -> dict[str, Any]:
    """One error reply for a route's `responses`: when it happens and what its body says."""
    return {"model": Problem, "description": description,
            "content": {"application/json": {"example": {"detail": example}}}}
