// What an audit row opens to: the answer as it was shown, and the label text each claim cites.
import type { AuditRow } from "../types";

const HEADING = "mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500";

export function AuditDetail({ row }: { row: AuditRow }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <div className={HEADING}>Answer</div>
        <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">{row.answer || "(none)"}</p>
        <div className="mt-2 text-xs text-slate-500">
          {row.input_tokens.toLocaleString()} tokens in · {row.output_tokens.toLocaleString()} out · stop: {row.stop_reason}
        </div>
      </div>
      <div>
        <div className={HEADING}>Cited passages</div>
        {row.citations.length === 0 && <p className="text-xs text-slate-500">No citations on this turn.</p>}
        <ul className="space-y-1.5">
          {row.citations.map((citation, index) => (
            <li key={index} className="text-xs text-slate-700">
              <b>[{citation.n}]</b> p. {citation.page}: “{citation.cited_text.trim().slice(0, 240)}”
            </li>
          ))}
        </ul>
        <div className={`${HEADING} mt-3`}>Why it was classified this way</div>
        <p className="text-xs text-slate-600">{row.triage?.rationale || "The turn failed before the message was classified."}</p>
      </div>
    </div>
  );
}
