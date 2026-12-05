// The audit trail: one row per chat turn, expandable to its answer and cited text.
import { Fragment, useEffect, useState } from "react";
import { api } from "../api";
import type { AuditRow } from "../types";
import { OutcomeChip } from "../ui/OutcomeChip";
import { outcomeOf } from "../ui/outcomes";
import { PageHeader } from "../ui/PageHeader";
import { AuditDetail } from "./AuditDetail";

const HEAD = "whitespace-nowrap px-3 py-2.5 font-semibold";
const COLUMNS = 8;

export function AuditView() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.audit().then(setRows).catch((failure: Error) => setError(failure.message));
  }, []);

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <PageHeader
        title="Audit trail"
        description="Every turn is recorded: the question, what became of it, the passages retrieved, the answer and the text each claim cites."
      >
        <span className="text-xs text-slate-400">{rows.length} turns shown · select a row to open it</span>
      </PageHeader>
      <div className="scroll-slim flex-1 overflow-auto">
        <div className="mx-auto max-w-6xl px-8 py-6">
          {error && <div className="rounded-lg bg-red-50 p-3 text-xs text-red-800">{error}</div>}
          {rows.length === 0 && !error && <p className="py-10 text-sm text-slate-500">No turns recorded yet.</p>}
          {rows.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-line bg-white">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className={HEAD}>#</th>
                    <th className={HEAD}>Time</th>
                    <th className={HEAD}>Asked as</th>
                    <th className={`${HEAD} w-full`}>Question</th>
                    <th className={HEAD}>What became of it</th>
                    <th className={`${HEAD} text-right`} title="Passages the answer quoted, out of those retrieved">
                      Cited
                    </th>
                    <th className={HEAD}>Model</th>
                    <th className={`${HEAD} text-right`}>Time taken</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <Fragment key={row.id}>
                      <tr
                        onClick={() => setOpen(open === row.id ? null : row.id)}
                        aria-expanded={open === row.id}
                        className="cursor-pointer border-b border-line last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-3 py-2.5 tabular-nums text-slate-500">{row.id}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                          {new Date(row.ts).toLocaleString([], { dateStyle: "short", timeStyle: "medium" })}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{row.audience === "hcp" ? "HCP" : "Patient"}</td>
                        <td className="w-full max-w-0 truncate px-3 py-2.5 text-ink" title={row.question}>{row.question}</td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <OutcomeChip outcome={outcomeOf(row)} />
                          {row.case_ids.map((id) => (
                            <span key={id} className="ml-1.5 whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                              {id}
                            </span>
                          ))}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                          {new Set(row.citations.map((citation) => citation.n)).size}/{row.retrieved.length}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{row.model || "–"}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">{(row.latency_ms / 1000).toFixed(1)} s</td>
                      </tr>
                      {open === row.id && (
                        <tr className="border-b border-line bg-slate-50/60">
                          <td colSpan={COLUMNS} className="px-5 py-4">
                            <AuditDetail row={row} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
