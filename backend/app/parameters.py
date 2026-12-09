"""Secrets from AWS Systems Manager Parameter Store, read once when the API starts.

On AWS the function's environment names the parameters, never their values:
MEDINFO_PARAMETERS="ANTHROPIC_API_KEY=/medinfo/anthropic-api-key,MEDINFO_SECRET_KEY=/medinfo/secret-key".
A laptop leaves it unset and keeps its values in backend/.env.
"""
import os
from typing import Any


def pairs(spec: str) -> list[tuple[str, str]]:
    """The (environment variable, parameter name) pairs a spec names.

    >>> pairs("ANTHROPIC_API_KEY=/medinfo/anthropic-api-key, MEDINFO_SECRET_KEY=/medinfo/secret-key")
    [('ANTHROPIC_API_KEY', '/medinfo/anthropic-api-key'), ('MEDINFO_SECRET_KEY', '/medinfo/secret-key')]
    >>> pairs("")
    []
    """
    found = []
    for item in filter(None, (part.strip() for part in spec.split(","))):
        variable, separator, name = item.partition("=")
        if not separator or not variable.strip() or not name.strip():
            raise ValueError(f"MEDINFO_PARAMETERS needs NAME=/parameter/name items, not {item!r}")
        found.append((variable.strip(), name.strip()))
    return found


def load(spec: str, client: Any = None) -> None:
    """Put each named parameter's decrypted value into the environment.

    A parameter that is missing or unreadable stops the start-up with the error from AWS.
    """
    wanted = pairs(spec)
    if not wanted:
        return
    if client is None:
        import boto3

        client = boto3.client("ssm")
    for variable, name in wanted:
        response = client.get_parameter(Name=name, WithDecryption=True)
        os.environ[variable] = response["Parameter"]["Value"]
