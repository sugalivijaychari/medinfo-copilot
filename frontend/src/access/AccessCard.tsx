// The card on the landing page that walks a visitor through asking for access.
import { useState, type FormEvent, type ReactNode } from "react";
import { access } from "../api";
import type { AccessForm, AccessState } from "../types";

const EMPTY_FORM: AccessForm = { first_name: "", last_name: "", email: "", company: "" };
const CODE_LENGTH = 6;
const FIELD =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none transition focus:border-accent";
const BUTTON =
  "w-full cursor-pointer rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition " +
  "hover:brightness-110 disabled:cursor-default disabled:opacity-50";

export function AccessCard({
  state,
  onState,
  onStartAgain,
}: {
  state: AccessState;
  onState: (state: AccessState) => void;
  onStartAgain: () => void;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [requestId, setRequestId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const attempt = async (event: FormEvent, action: () => Promise<void>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const sendForm = (event: FormEvent) =>
    attempt(event, async () => setRequestId((await access.request(form)).request_id));
  const sendCode = (event: FormEvent) => attempt(event, async () => onState(await access.verify(requestId, code)));
  const startAgain = () => {
    setRequestId("");
    setCode("");
    setError("");
    onStartAgain();
  };

  if (state.status === "pending")
    return (
      <Card title="Waiting for approval">
        <p>
          Thank you, {state.first_name}. Your email is verified and your request has been sent to the owner. This page
          opens by itself as soon as it is approved, and you will get an email at <b>{state.email}</b>.
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> Checking every few seconds…
        </div>
      </Card>
    );
  if (state.status === "declined" || state.status === "expired")
    return (
      <Card title={state.status === "expired" ? "Your access has ended" : "Request not approved"}>
        <p>
          {state.status === "expired"
            ? "Access lasts 24 hours from approval. You are welcome to ask again."
            : "This request was not approved. If you think that is a mistake, you can ask again."}
        </p>
        <button className={`${BUTTON} mt-4`} onClick={startAgain}>
          Ask again
        </button>
      </Card>
    );

  if (requestId)
    return (
      <Card title="Check your email">
        <p>
          We sent a {CODE_LENGTH}-digit code to <b>{form.email}</b>. It is valid for 10 minutes.
        </p>
        <form onSubmit={sendCode} className="mt-4 space-y-3">
          <input
            className={`${FIELD} text-center text-lg tracking-[0.4em]`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            placeholder="······"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            autoFocus
          />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <button className={BUTTON} disabled={busy || code.length !== CODE_LENGTH}>
            {busy ? "Checking…" : "Verify email"}
          </button>
          <button type="button" onClick={startAgain} className="w-full cursor-pointer text-xs text-slate-500 hover:text-accent">
            Use a different email
          </button>
        </form>
      </Card>
    );

  const field = (name: keyof AccessForm, label: string, type = "text", autoComplete = "") => (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <input
        className={`${FIELD} mt-1`}
        type={type}
        autoComplete={autoComplete}
        required
        value={form[name]}
        onChange={(event) => setForm({ ...form, [name]: event.target.value })}
      />
    </label>
  );
  return (
    <Card title="Request access">
      <p>Access is approved by hand and lasts 24 hours. It takes a minute.</p>
      <form onSubmit={sendForm} className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {field("first_name", "First name", "text", "given-name")}
          {field("last_name", "Last name", "text", "family-name")}
        </div>
        {field("email", "Work email", "email", "email")}
        {field("company", "Company", "text", "organization")}
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button className={BUTTON} disabled={busy}>
          {busy ? "Sending code…" : "Email me a code"}
        </button>
      </form>
    </Card>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-1.5 text-sm leading-relaxed text-slate-600">{children}</div>
    </div>
  );
}
