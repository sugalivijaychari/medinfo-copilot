"""Sending email: through Amazon SES, or to the server log when the setting says so."""
import logging

from .. import config
from .secrets import AccessNotConfigured

log = logging.getLogger("medinfo.mail")


def _send_with_ses(to: str, subject: str, text: str) -> None:
    import boto3  # imported late: only a server that sends mail needs it loaded

    boto3.client("sesv2", region_name=config.AWS_REGION).send_email(
        FromEmailAddress=config.EMAIL_FROM,
        Destination={"ToAddresses": [to]},
        Content={"Simple": {"Subject": {"Data": subject}, "Body": {"Text": {"Data": text}}}},
    )


def send(to: str, subject: str, text: str) -> None:
    """Deliver one plain-text email by the configured method. An unknown method is an error."""
    if config.EMAIL_DELIVERY == "ses":
        _send_with_ses(to, subject, text)
    elif config.EMAIL_DELIVERY == "log":
        log.info("EMAIL to %s | %s\n%s", to, subject, text)
    else:
        raise AccessNotConfigured('MEDINFO_EMAIL_DELIVERY must be "ses" or "log" in backend/.env.')
