"""The two small pages the owner sees after clicking a link in the request email."""
from html import escape

from .model import AccessRequest

PAGE = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>MedInfo Copilot access</title>
<style>body{{font-family:system-ui,sans-serif;background:#f6f7f5;color:#0f1f2e;display:grid;
place-items:center;min-height:100vh;margin:0}}main{{background:#fff;border:1px solid #e2e5e1;
border-radius:14px;padding:28px 32px;max-width:440px}}h1{{font-size:20px;margin:0 0 8px}}
p{{line-height:1.5;color:#475569}}button{{background:#0f766e;color:#fff;border:0;border-radius:10px;
padding:10px 18px;font-size:15px;cursor:pointer}}</style></head><body><main>{body}</main></body></html>"""


# Behind CloudFront the API is a Lambda function URL that only CloudFront may call. CloudFront signs
# each request for it but does not read a body to sign it, so the page sends the body's SHA-256 in
# x-amz-content-sha256. Without scripts the form still posts plainly, which a laptop accepts.
SEND_WITH_BODY_HASH = """<script>
document.querySelector("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target, button = form.querySelector("button");
  button.disabled = true;
  try {
    const body = new URLSearchParams(new FormData(form)).toString();
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    const reply = await fetch(form.action, {method: "POST", body, headers: {
      "Content-Type": "application/x-www-form-urlencoded", "x-amz-content-sha256": hash}});
    document.open(); document.write(await reply.text()); document.close();
  } catch (error) {
    button.disabled = false;
    form.insertAdjacentHTML("beforeend", "<p>The decision could not be sent. Try again.</p>");
  }
});
</script>"""


def _person(request: AccessRequest) -> str:
    return (f"<p><b>{escape(request.full_name)}</b><br>{escape(request.email)}<br>"
            f"{escape(request.company)}</p>")


def confirm_page(request: AccessRequest, token: str, decision: str) -> str:
    """A page with one button. The decision is made by the button's POST, never by opening the
    link, so a mail scanner that follows links cannot approve anyone."""
    verb = "Approve" if decision == "approve" else "Decline"
    form = (f'<form method="post" action="/api/access/decide">'
            f'<input type="hidden" name="token" value="{escape(token)}">'
            f'<input type="hidden" name="decision" value="{escape(decision)}">'
            f"<button>{verb} this request</button></form>{SEND_WITH_BODY_HASH}")
    return PAGE.format(body=f"<h1>{verb} access?</h1>{_person(request)}{form}")


def result_page(request: AccessRequest, emailed: bool = True) -> str:
    """What was decided, and whether the visitor could be told by email."""
    outcome = {"approved": "Access approved", "declined": "Request declined"}.get(
        request.status, f"Request is {request.status}")
    told = ("They have been emailed." if emailed else
            "The email to them could not be sent (the server log has the reason). "
            "Their waiting page updates by itself.")
    return PAGE.format(body=f"<h1>{outcome}</h1>{_person(request)}<p>{told}</p>")


def message_page(title: str, text: str) -> str:
    return PAGE.format(body=f"<h1>{escape(title)}</h1><p>{escape(text)}</p>")
