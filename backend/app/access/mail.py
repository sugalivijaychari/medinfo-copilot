"""Sending email: through Amazon SES, or to the server log when the setting says so."""
import logging

from .. import config
from .secrets import AccessNotConfigured

log = logging.getLogger("medinfo.mail")


class MailNotSent(RuntimeError):
    """The email service refused the message or could not be reached. The log has the reason."""


def _send_with_ses(to: str, subject: str, text: str) -> None:
    # Imported late: only a server that sends mail needs these loaded.
    import boto3
    from botocore.exceptions import BotoCoreError, ClientError

    try:
        boto3.client("sesv2", region_name=config.AWS_REGION).send_email(
            FromEmailAddress=config.EMAIL_FROM,
            Destination={"ToAddresses": [to]},
            Content={"Simple": {"Subject": {"Data": subject}, "Body": {"Text": {"Data": text}}}},
        )
    except (BotoCoreError, ClientError) as error:
        # For example an account still in the SES sandbox sending to an unverified address.
        log.error("Email to %s was not sent: %s", to, error)
        raise MailNotSent(str(error)) from error


def send(to: str, subject: str, text: str) -> None:
    """Deliver one plain-text email by the configured method, or raise MailNotSent.

    An unknown method is a configuration error.
    """
    if config.EMAIL_DELIVERY == "ses":
        _send_with_ses(to, subject, text)
    elif config.EMAIL_DELIVERY == "log":
        log.info("EMAIL to %s | %s\n%s", to, subject, text)
    else:
        raise AccessNotConfigured('MEDINFO_EMAIL_DELIVERY must be "ses" or "log" in backend/.env.')
