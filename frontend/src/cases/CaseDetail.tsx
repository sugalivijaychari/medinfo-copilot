// One case as a reviewer sees it: the report, what was extracted, their notes and the next step.
import { useEffect, useState } from "react";
import type { CaseRecord } from "../types";
import { AdverseEventDetail } from "./AdverseEventDetail";
import { Action, Card } from "./parts";
import { KINDS, statusNamed } from "./vocabulary";

const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function CaseDetail({
  record,
  onUpdate,
}: {
  record: CaseRecord;
  onUpdate: (patch: { status?: CaseRecord["status"]; reviewer_notes?: string }) => void;
}) {
  const [notes, setNotes] = useState(record.reviewer_notes);
  useEffect(() => setNotes(record.reviewer_notes), [record.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-8 py-6">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{KINDS[record.kind].label}</div>
          <h2 className="text-xl font-semibold text-ink">{record.id}</h2>
          <div className="mt-0.5 text-xs text-slate-500">
            Opened {when(record.created_at)} · reported via {record.audience === "hcp" ? "HCP" : "patient"} chat
            {record.product ? ` · ${record.product}` : ""}
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${statusNamed(record.status).chip}`}>
          {statusNamed(record.status).label}
        </span>
      </div>

      <Card title="Verbatim report">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">“{record.source_text}”</p>
      </Card>

      {record.kind === "adverse_event" && <AdverseEventDetail record={record} />}
      {record.kind === "mi_request" && (
        <Card title="Why this was routed">
          <p className="text-sm text-slate-800">{record.payload.reason || "Question concerns a use outside the approved labeling."}</p>
          <p className="mt-2 text-xs text-slate-500">
            The assistant did not discuss the unapproved use. A Medical Information specialist responds to unsolicited
            off-label requests.
          </p>
        </Card>
      )}

      <Card title="Reviewer notes">
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          onBlur={() => notes !== record.reviewer_notes && onUpdate({ reviewer_notes: notes })}
          rows={3}
          placeholder="Follow-up attempts, medical assessment, causality…"
          className="w-full resize-y rounded-lg border border-line bg-white p-2.5 text-sm outline-none focus:border-accent"
        />
      </Card>

      <div className="flex flex-wrap gap-2">
        {record.status === "new" && <Action onClick={() => onUpdate({ status: "in_review" })}>Start review</Action>}
        {record.status !== "submitted" && record.status !== "closed" && (
          <Action primary onClick={() => onUpdate({ status: "submitted" })}>
            {record.kind === "adverse_event" ? "Submit to Drug Safety (simulated)" : "Send to Medical Information (simulated)"}
          </Action>
        )}
        {record.status !== "closed" && <Action onClick={() => onUpdate({ status: "closed" })}>Close</Action>}
        {record.status === "closed" && <Action onClick={() => onUpdate({ status: "new" })}>Reopen</Action>}
      </div>
    </div>
  );
}
