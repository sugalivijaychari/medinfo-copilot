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
  UploadTarget,
} from "./types";
import { send } from "./send";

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

const asJson = { method: "POST" as const, headers: { "Content-Type": "application/json" } };

export const access = {
  me: () => fetch("/api/access/me").then((r) => json<AccessState>(r)),
  request: (form: AccessForm) =>
    send("/api/access/request", { ...asJson, body: JSON.stringify(form) }).then((r) =>
      json<{ request_id: string; email: string }>(r),
    ),
  verify: (request_id: string, code: string) =>
    send("/api/access/verify", { ...asJson, body: JSON.stringify({ request_id, code }) }).then((r) =>
      json<AccessState>(r),
    ),
  signOut: () => send("/api/access/sign-out", { method: "POST" }).then((r) => json<AccessState>(r)),
};

export const api = {
  health: () => fetch("/api/health").then((r) => json<Health>(r)),
  documents: () => fetch("/api/documents").then((r) => json<DocumentInfo[]>(r)),
  upload: uploadLabel,
  remove: (id: string) => send(`/api/documents/${id}`, { method: "DELETE" }).then((r) => json<unknown>(r)),
  highlight: (docId: string, page: number, quote: string, chunkId?: number) => {
    const params = new URLSearchParams({ page: String(page), q: quote.slice(0, 1500) });
    if (chunkId !== undefined) params.set("chunk_id", String(chunkId));
    return fetch(`/api/documents/${docId}/highlight?${params}`).then((r) => json<Highlight>(r));
  },
  cases: () => fetch("/api/cases").then((r) => json<CaseRecord[]>(r)),
  updateCase: (id: string, patch: { status?: CaseRecord["status"]; reviewer_notes?: string }) =>
    send(`/api/cases/${id}`, {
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
  const res = await send("/api/chat", { ...asJson, body: JSON.stringify(body), signal });
  if (!res.ok) await json(res); // throws with the server's own reason, e.g. no questions left
  await readEvents(res, (event, data) => onEvent({ event, data } as StreamEvent));
}

const CUT_OFF =
  "The connection closed before the label was stored. Reload the library to see whether it was added.";

/** Why the file was not taken. The label bucket answers in XML; a laptop's API in its own JSON. */
async function refusedUpload(res: Response): Promise<never> {
  if (res.headers.get("content-type")?.includes("json")) await json(res); // throws with the reason
  const code = /<Code>([^<]+)<\/Code>/.exec(await res.text())?.[1] ?? `${res.status} ${res.statusText}`;
  throw new Error(
    code === "EntityTooLarge" ? "The file is larger than the upload limit." : `The file could not be sent (${code}).`,
  );
}

/**
 * Add a label in three steps, reporting each step the server announces, and return the stored label.
 * A request to the API on AWS carries at most 6 MB, so the file itself goes to the label bucket
 * with a form the API signs; on a laptop the same form posts back to the API.
 */
async function uploadLabel(file: File, onStep: (step: UploadStep) => void): Promise<DocumentInfo> {
  const target = await send("/api/documents/uploads", { method: "POST" }).then((r) => json<UploadTarget>(r));
  const form = new FormData();
  for (const [name, value] of Object.entries(target.fields)) form.append(name, value);
  form.append("file", file); // last: the bucket reads the fields before the file
  const sent = await fetch(target.url, { method: "POST", body: form });
  if (!sent.ok) await refusedUpload(sent);
  const res = await send("/api/documents", {
    ...asJson,
    body: JSON.stringify({ upload_id: target.upload_id, filename: file.name }),
  });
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
