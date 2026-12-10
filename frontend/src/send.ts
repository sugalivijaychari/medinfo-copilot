// Requests that change something. On AWS the API is a Lambda function URL that only CloudFront may
// call: CloudFront signs each request for it, but does not read a request's body to sign it. So the
// browser sends the body's SHA-256 in x-amz-content-sha256, and CloudFront signs with that. A
// laptop's API ignores the header. Reads (GET) carry no body and need nothing.

/** The SHA-256 of a text, as 64 lowercase hex digits. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

interface Change {
  method: "POST" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  body?: string; // JSON text, or nothing
  signal?: AbortSignal;
}

/** fetch for a request that changes something, with its body's hash. */
export async function send(url: string, change: Change): Promise<Response> {
  const hash = await sha256Hex(change.body ?? "");
  return fetch(url, { ...change, headers: { ...change.headers, "x-amz-content-sha256": hash } });
}
