// The review queue in miniature: one case of each kind, each at a different point of review.
// The messages are invented examples like the slides'; the names and colours are the queue's own.
import { KINDS, STATUSES, statusNamed } from "../../cases/vocabulary";
import type { CaseRecord } from "../../types";

const ROWS: { kind: CaseRecord["kind"]; prefix: string; message: string; status: CaseRecord["status"] }[] = [
  { kind: "adverse_event", prefix: "AE", message: "My father has had nosebleeds every day since he started Eliquis.", status: "new" },
  { kind: "mi_request", prefix: "MIR", message: "Can Eliquis be used to prevent migraines?", status: "in_review" },
  { kind: "product_complaint", prefix: "PQC", message: "The pack I received had a broken seal.", status: "submitted" },
];

export function QueueIllustration() {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <span className="text-xs font-semibold text-ink">Review queue</span>
        <span className="hidden items-center gap-1 text-[10.5px] text-slate-500 sm:flex">
          {STATUSES.map((status, index) => (
            <span key={status.status} className="flex items-center gap-1">
              {index > 0 && <span className="text-slate-300">›</span>}
              {status.label}
            </span>
          ))}
        </span>
      </div>
      <ul className="divide-y divide-line">
        {ROWS.map((row) => {
          const status = statusNamed(row.status);
          return (
            <li key={row.kind} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <span className={`h-2 w-2 rounded-full ${KINDS[row.kind].dot}`} />
              <span className="min-w-0">
                <span className="flex items-baseline gap-2">
                  <span className="truncate text-[12.5px] font-medium text-ink">{KINDS[row.kind].label}</span>
                  <code className="shrink-0 font-mono text-[10.5px] text-slate-400">{row.prefix}-…</code>
                </span>
                <span className="block truncate text-[11.5px] text-slate-500">“{row.message}”</span>
              </span>
              <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-medium ${status.chip}`}>{status.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
