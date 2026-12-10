"""Call the Lambda function's own URL, signed with this machine's AWS identity, to check it
before CloudFront sends visitors there. Prints the status, the time to the first byte and to the
end, and the start of the reply.

    python scripts/call_function.py https://<id>.lambda-url.ap-south-1.on.aws/ /api/health
    python scripts/call_function.py <function url> /api/access/request --post '{"first_name": ...}'

`./deploy.sh` prints the URL as the Terraform output `function_url`. The identity needs
lambda:InvokeFunctionUrl on the function, which an administrator has.
"""
import hashlib
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

import boto3
from botocore.auth import SigV4Auth
from botocore.awsrequest import AWSRequest

CHARACTERS_SHOWN = 1500


def signed(url: str, method: str, body: bytes | None) -> urllib.request.Request:
    """The request with an AWS Signature Version 4 for the Lambda service, as CloudFront signs it."""
    region = urlsplit(url).hostname.split(".")[2]  # <id>.lambda-url.<region>.on.aws
    headers = {"x-amz-content-sha256": hashlib.sha256(body or b"").hexdigest()}
    if body is not None:
        headers["Content-Type"] = "application/json"
    request = AWSRequest(method=method, url=url, data=body, headers=headers)
    SigV4Auth(boto3.Session().get_credentials(), "lambda", region).add_auth(request)
    return urllib.request.Request(url, data=body, method=method, headers=dict(request.headers))


def main() -> None:
    if len(sys.argv) not in (3, 5) or (len(sys.argv) == 5 and sys.argv[3] != "--post"):
        sys.exit(__doc__)
    url = sys.argv[1].rstrip("/") + sys.argv[2]
    body = sys.argv[4].encode() if len(sys.argv) == 5 else None
    started = time.monotonic()
    try:
        with urllib.request.urlopen(signed(url, "POST" if body is not None else "GET", body)) as reply:
            status, first = reply.status, reply.read(1)
            first_byte = time.monotonic() - started
            text = (first + reply.read()).decode(errors="replace")
    except urllib.error.HTTPError as refusal:
        status, first_byte, text = refusal.code, time.monotonic() - started, refusal.read().decode()
    print(f"{status} after {first_byte:.1f} s to the first byte, {time.monotonic() - started:.1f} s in all")
    print(text[:CHARACTERS_SHOWN])


if __name__ == "__main__":
    main()
