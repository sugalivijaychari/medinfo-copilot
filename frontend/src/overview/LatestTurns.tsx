// The most recent messages, each with what became of it and the cases it opened.
import type { AuditRow } from "../types";
import { OutcomeChip } from "../ui/OutcomeChip";
import { outcomeOf } from "../ui/outcomes";

const clock = (iso: string) => new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function LatestTurns({ rows }: { rows: AuditRow[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => (
        <li key={row.id} className="py-2.5">
          <div className="truncate text-[13px] text-slate-800" title={row.question}>
            {row.question}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <OutcomeChip outcome={outcomeOf(row)} />
            {row.case_ids.map((id) => (
              <span key={id} className="whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                {id}
              </span>
            ))}
            <span className="ml-auto whitespace-nowrap text-xs tabular-nums text-slate-500">{clock(row.ts)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
