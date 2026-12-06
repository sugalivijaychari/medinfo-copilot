// Calls to the MedInfo API. Every failure becomes an Error with the server's own message.
import type {
  AccessForm,
  AccessState,
  AuditRow,
  Audience,
  CaseRecord,
  DocumentInfo,
  Health,
  Highlight,
  Overview,
  StreamEvent,
  UploadStep,
} from "./types";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {
      /* not JSON */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

// The Swagger UI page the API serves about itself. Anyone may open it.
export const API_REFERENCE = "/api/docs";
// The OpenAPI document that page is drawn from, for tools that read it.
export const API_SCHEMA = "/api/openapi.json";

const asJson = { method: "POST", headers: { "Content-Type": "application/json" } };

export const access = {
  me: () => fetch("/api/access/me").then((r) => json<AccessState>(r)),
  request: (form: AccessForm) =>
    fetch("/api/access/request", { ...asJson, body: JSON.stringify(form) }).then((r) =>
      json<{ request_id: string; email: string }>(r),
    ),
  verify: (request_id: string, code: string) =>
    fetch("/api/access/verify", { ...asJson, body: JSON.stringify({ request_id, code }) }).then((r) =>
      json<AccessState>(r),
    ),
  signOut: () => fetch("/api/access/sign-out", { method: "POST" }).then((r) => json<AccessState>(r)),
};

export const api = {
  health: () => fetch("/api/health").then((r) => json<Health>(r)),
  documents: () => fetch("/api/documents").then((r) => json<DocumentInfo[]>(r)),
  upload: uploadLabel,
  remove: (id: string) => fetch(`/api/documents/${id}`, { method: "DELETE" }).then((r) => json<unknown>(r)),
  highlight: (docId: string, page: number, quote: string, chunkId?: number) => {
    const params = new URLSearchParams({ page: String(page), q: quote.slice(0, 1500) });
    if (chunkId !== undefined) params.set("chunk_id", String(chunkId));
    return fetch(`/api/documents/${docId}/highlight?${params}`).then((r) => json<Highlight>(r));
  },
  cases: () => fetch("/api/cases").then((r) => json<CaseRecord[]>(r)),
  updateCase: (id: string, patch: { status?: CaseRecord["status"]; reviewer_notes?: string }) =>
    fetch(`/api/cases/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then((r) => json<CaseRecord>(r)),
  audit: (limit = 100) => fetch(`/api/audit?limit=${limit}`).then((r) => json<AuditRow[]>(r)),
  overview: () => fetch("/api/overview").then((r) => json<Overview>(r)),
};

/** Deliver each server-sent event of a reply as it arrives. Comment lines, the keep-alives, carry no data. */
async function readEvents(res: Response, onEvent: (event: string, data: unknown) => void): Promise<void> {
  if (!res.body) throw new Error("The server sent no stream.");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut: number;
    while ((cut = buffer.indexOf("\n\n")) >= 0) {
      const frame = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      let event = "message";
      let data = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event: ")) event = line.slice(7).trim();
        else if (line.startsWith("data: ")) data += line.slice(6);
      }
      if (data) onEvent(event, JSON.parse(data));
    }
  }
}

/** POST /api/chat and deliver each server-sent event as it arrives. */
export async function streamChat(
  body: { message: string; history: { role: string; content: string }[]; audience: Audience; conversation_id: string },
  onEvent: (e: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) await json(res); // throws with the server's own reason, e.g. no questions left
  await readEvents(res, (event, data) => onEvent({ event, data } as StreamEvent));
}

const CUT_OFF =
  "The connection closed before the label was stored. Reload the library to see whether it was added.";

/** POST /api/documents, reporting each step the server announces, and return the stored label. */
async function uploadLabel(file: File, onStep: (step: UploadStep) => void): Promise<DocumentInfo> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/documents", { method: "POST", body });
  if (!res.ok) await json(res); // too large, not a PDF, or no access: the server's own reason
  // Set from inside the callback, which TypeScript cannot follow: the cast keeps it from assuming null.
  let stored = null as DocumentInfo | null;
  let failure = "";
  try {
    await readEvents(res, (event, data) => {
      if (event === "progress") onStep(data as UploadStep);
      else if (event === "label") stored = data as DocumentInfo;
      else if (event === "error") failure = (data as { message: string }).message;
    });
  } catch (error) {
    throw new Error(`${CUT_OFF} (${(error as Error).message})`);
  }
  if (failure) throw new Error(failure);
  if (!stored) throw new Error(CUT_OFF);
  return stored;
}
