// The queue of items routed to people, and the review screen for one of them.
import { useEffect, useState } from "react";
import { api } from "../api";
import type { CaseRecord } from "../types";
import { AdverseEventDetail } from "./AdverseEventDetail";
import { Action, Card } from "./parts";

const KIND: Record<CaseRecord["kind"], { label: string; dot: string }> = {
  adverse_event: { label: "Adverse event", dot: "bg-amber-500" },
  mi_request: { label: "Medical Information request", dot: "bg-indigo-500" },
  product_complaint: { label: "Product quality complaint", dot: "bg-slate-500" },
};
const STATUS: Record<CaseRecord["status"], string> = {
  new: "bg-amber-100 text-amber-900",
  in_review: "bg-sky-100 text-sky-900",
  submitted: "bg-emerald-100 text-emerald-900",
  closed: "bg-slate-200 text-slate-700",
};
const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function CasesView({ focusId, onChanged }: { focusId: string | null; onChanged: () => void }) {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [selected, setSelected] = useState<string | null>(focusId);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const load = () =>
    api
      .cases()
      .then((rows) => {
        setCases(rows);
        setSelected((cur) => cur ?? rows[0]?.id ?? null);
      })
      .catch((e: Error) => setError(e.message));

  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (focusId) setSelected(focusId);
  }, [focusId]);

  const current = cases.find((c) => c.id === selected) ?? null;
  useEffect(() => setNotes(current?.reviewer_notes ?? ""), [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = async (patch: { status?: CaseRecord["status"]; reviewer_notes?: string }) => {
    if (!current) return;
    try {
      await api.updateCase(current.id, patch);
      await load();
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="flex h-full min-w-0 flex-1">
      <div className="scroll-slim w-[340px] shrink-0 overflow-auto border-r border-line bg-white">
        <div className="border-b border-line px-5 py-4">
          <h1 className="text-base font-semibold text-ink">Safety &amp; Medical Information queue</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Items the assistant routed for human review. Nothing leaves this queue without a reviewer.
          </p>
        </div>
        {error && <div className="m-3 rounded-lg bg-red-50 p-3 text-xs text-red-800">{error}</div>}
        {cases.length === 0 && !error && (
          <p className="px-5 py-8 text-sm text-slate-500">
            No cases yet. Describe a side effect in the chat, or ask about an unapproved use, and it will appear here.
          </p>
        )}
        {cases.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelected(c.id)}
            className={`block w-full cursor-pointer border-b border-line px-5 py-3 text-left transition ${
              c.id === selected ? "bg-accent-soft" : "hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${KIND[c.kind].dot}`} />
              <span className="text-[13px] font-semibold text-ink">{c.id}</span>
              <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS[c.status]}`}>
                {c.status.replace("_", " ")}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {KIND[c.kind].label}
              {c.product ? ` · ${c.product}` : ""}
            </div>
            <div className="mt-0.5 truncate text-xs text-slate-400">{c.source_text}</div>
          </button>
        ))}
      </div>

      <div className="scroll-slim min-w-0 flex-1 overflow-auto">
        {!current ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">Select a case</div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-5 px-8 py-6">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{KIND[current.kind].label}</div>
                <h2 className="text-xl font-semibold text-ink">{current.id}</h2>
                <div className="mt-0.5 text-xs text-slate-500">
                  Opened {when(current.created_at)} · reported via {current.audience === "hcp" ? "HCP" : "patient"} chat
                  {current.product ? ` · ${current.product}` : ""}
                </div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${STATUS[current.status]}`}>
                {current.status.replace("_", " ")}
              </span>
            </div>

            <Card title="Verbatim report">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">“{current.source_text}”</p>
            </Card>

            {current.kind === "adverse_event" && <AdverseEventDetail record={current} />}
            {current.kind === "mi_request" && (
              <Card title="Why this was routed">
                <p className="text-sm text-slate-800">{current.payload.reason || "Question concerns a use outside the approved labeling."}</p>
                <p className="mt-2 text-xs text-slate-500">
                  The assistant did not discuss the unapproved use. A Medical Information specialist responds to unsolicited
                  off-label requests.
                </p>
              </Card>
            )}

            <Card title="Reviewer notes">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => notes !== current.reviewer_notes && update({ reviewer_notes: notes })}
                rows={3}
                placeholder="Follow-up attempts, medical assessment, causality…"
                className="w-full resize-y rounded-lg border border-line bg-white p-2.5 text-sm outline-none focus:border-accent"
              />
            </Card>

            <div className="flex flex-wrap gap-2">
              {current.status === "new" && <Action onClick={() => update({ status: "in_review" })}>Start review</Action>}
              {current.status !== "submitted" && current.status !== "closed" && (
                <Action primary onClick={() => update({ status: "submitted" })}>
                  {current.kind === "adverse_event" ? "Submit to Drug Safety (simulated)" : "Send to Medical Information (simulated)"}
                </Action>
              )}
              {current.status !== "closed" && <Action onClick={() => update({ status: "closed" })}>Close</Action>}
              {current.status === "closed" && <Action onClick={() => update({ status: "new" })}>Reopen</Action>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
