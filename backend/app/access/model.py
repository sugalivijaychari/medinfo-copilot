"""A request for access and the states it moves through."""
from dataclasses import dataclass
from datetime import datetime, timezone

# unverified: the form was sent and a code emailed. pending: the email is proven and the owner
# has been asked. approved / declined: the owner decided.
STATUSES = ("unverified", "pending", "approved", "declined")


def now() -> datetime:
    return datetime.now(timezone.utc)


@dataclass(frozen=True)
class AccessRequest:
    id: str
    first_name: str
    last_name: str
    email: str
    company: str
    status: str
    is_owner: bool
    created_at: datetime
    code_expires_at: datetime | None
    code_attempts: int
    access_expires_at: datetime | None
    questions_asked: int

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    def access_is_open(self, at: datetime) -> bool:
        """Approved, and the access window has not run out."""
        return (self.status == "approved" and self.access_expires_at is not None
                and at < self.access_expires_at)

    def questions_left(self, allowed: int) -> int | None:
        """How many questions remain; None for the owner, who has no limit."""
        return None if self.is_owner else max(0, allowed - self.questions_asked)
