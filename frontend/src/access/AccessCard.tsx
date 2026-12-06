// The card on the landing page that walks a visitor through asking for access.
import { useState, type FormEvent } from "react";
import { access } from "../api";
import type { AccessForm, AccessState } from "../types";
import { Icon } from "../ui/Icon";
import { CardFrame } from "./CardFrame";
import { ACCESS_HOURS, CODE_LENGTH, MINUTES_A_CODE_IS_VALID, QUESTIONS_PER_ACCESS } from "./limits";

const EMPTY_FORM: AccessForm = { first_name: "", last_name: "", email: "", company: "" };
const FIELD =
  "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition " +
  "focus:border-accent focus:ring-2 focus:ring-accent/15";
const BUTTON =
  "flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold " +
  "text-white transition hover:brightness-110 disabled:cursor-default disabled:opacity-50";
const STEP = { details: 0, code: 1, approval: 2 };

export function AccessCard({
  state,
  onState,
  onStartAgain,
  firstFieldId,
}: {
  state: AccessState;
  onState: (state: AccessState) => void;
  onStartAgain: () => void;
  firstFieldId: string; // so a "Request access" button elsewhere can put the cursor here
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
  const problem = error && (
    <p role="alert" className="text-sm text-red-700">
      {error}
    </p>
  );

  if (state.status === "pending")
    return (
      <CardFrame step={STEP.approval} title="Waiting for approval">
        <p>
          Thank you, {state.first_name}. Your email is verified and your request has been sent to the owner. This page
          opens by itself as soon as it is approved, and you will get an email at <b>{state.email}</b>.
        </p>
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> Checking every few seconds…
        </div>
      </CardFrame>
    );
  if (state.status === "declined" || state.status === "expired")
    return (
      <CardFrame step={null} title={state.status === "expired" ? "Your access has ended" : "Request not approved"}>
        <p>
          {state.status === "expired"
            ? `Access lasts ${ACCESS_HOURS} hours from approval. You are welcome to ask again.`
            : "This request was not approved. If you think that is a mistake, you can ask again."}
        </p>
        <button className={`${BUTTON} mt-5`} onClick={startAgain}>
          Ask again
        </button>
      </CardFrame>
    );

  if (requestId)
    return (
      <CardFrame step={STEP.code} title="Check your email">
        <p>
          We sent a {CODE_LENGTH}-digit code to <b>{form.email}</b>. It is valid for {MINUTES_A_CODE_IS_VALID} minutes.
        </p>
        <form onSubmit={sendCode} className="mt-5 space-y-3">
          <input
            id={firstFieldId}
            aria-label="The code from the email"
            className={`${FIELD} text-center text-lg tracking-[0.4em]`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            placeholder="······"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            autoFocus
          />
          {problem}
          <button className={BUTTON} disabled={busy || code.length !== CODE_LENGTH}>
            {busy ? "Checking…" : "Verify email"}
          </button>
          <button type="button" onClick={startAgain} className="w-full cursor-pointer text-xs text-slate-500 hover:text-accent">
            Use a different email
          </button>
        </form>
      </CardFrame>
    );

  const field = (name: keyof AccessForm, label: string, type: string, autoComplete: string) => (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <input
        id={name === "first_name" ? firstFieldId : undefined}
        className={FIELD}
        type={type}
        autoComplete={autoComplete}
        required
        value={form[name]}
        onChange={(event) => setForm({ ...form, [name]: event.target.value })}
      />
    </label>
  );
  return (
    <CardFrame step={STEP.details} title="Request access">
      <p>
        Approved by hand. Access lasts {ACCESS_HOURS} hours and {QUESTIONS_PER_ACCESS} questions.
      </p>
      <form onSubmit={sendForm} className="mt-5 space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          {field("first_name", "First name", "text", "given-name")}
          {field("last_name", "Last name", "text", "family-name")}
        </div>
        {field("email", "Work email", "email", "email")}
        {field("company", "Company", "text", "organization")}
        {problem}
        <button className={BUTTON} disabled={busy}>
          {busy ? "Sending code…" : "Email me a code"}
          {!busy && <Icon name="arrow" size={16} />}
        </button>
      </form>
    </CardFrame>
  );
}
