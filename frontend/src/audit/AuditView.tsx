// The audit trail: one row per chat turn, expandable to its answer and cited text.
import { Fragment, useEffect, useState } from "react";
import { api } from "../api";
import type { AuditRow } from "../types";

export function AuditView() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.audit().then(setRows).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div className="scroll-slim min-w-0 flex-1 overflow-auto">
      <div className="mx-auto max-w-6xl px-8 py-6">
        <h1 className="text-base font-semibold text-ink">Audit trail</h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Every turn is recorded: the question, how it was routed, which passages were retrieved, the answer and the exact
          text each claim cites.
        </p>
        {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-800">{error}</div>}
        {rows.length === 0 && !error && <p className="py-10 text-sm text-slate-500">No turns recorded yet.</p>}

        {rows.length > 0 && (
          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Time</th>
                  <th className="px-3 py-2 font-semibold">Audience</th>
                  <th className="px-3 py-2 font-semibold">Question</th>
                  <th className="px-3 py-2 font-semibold">Routing</th>
                  <th className="px-3 py-2 text-right font-semibold">Cited</th>
                  <th className="px-3 py-2 font-semibold">Model</th>
                  <th className="px-3 py-2 text-right font-semibold">Latency</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const cited = new Set(r.citations.map((c) => c.n)).size;
                  return (
                    <Fragment key={r.id}>
                      <tr
                        onClick={() => setOpen(open === r.id ? null : r.id)}
                        className="cursor-pointer border-b border-line last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-3 py-2 tabular-nums text-slate-500">{r.id}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                          {new Date(r.ts).toLocaleString([], { dateStyle: "short", timeStyle: "medium" })}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{r.audience === "hcp" ? "HCP" : "Patient"}</td>
                        <td className="max-w-[340px] truncate px-3 py-2 text-ink">{r.question}</td>
                        <td className="px-3 py-2">
                          <span className="text-slate-700">{r.triage.intent ?? "–"}</span>
                          {r.case_ids.map((id) => (
                            <span key={id} className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                              {id}
                            </span>
                          ))}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                          {cited}/{r.retrieved.length}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{r.model || "–"}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-600">{(r.latency_ms / 1000).toFixed(1)} s</td>
                      </tr>
                      {open === r.id && (
                        <tr className="border-b border-line bg-slate-50/60">
                          <td colSpan={8} className="px-5 py-4">
                            <div className="grid gap-4 md:grid-cols-2">
                              <div>
                                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Answer</div>
                                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-800">{r.answer || "(none)"}</p>
                                <div className="mt-2 text-xs text-slate-500">
                                  {r.input_tokens.toLocaleString()} tokens in · {r.output_tokens.toLocaleString()} out · stop: {r.stop_reason}
                                </div>
                              </div>
                              <div>
                                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                  Cited passages
                                </div>
                                {r.citations.length === 0 && <p className="text-xs text-slate-500">No citations on this turn.</p>}
                                <ul className="space-y-1.5">
                                  {r.citations.map((c, i) => (
                                    <li key={i} className="text-xs text-slate-700">
                                      <b>[{c.n}]</b> p. {c.page}: “{c.cited_text.trim().slice(0, 240)}”
                                    </li>
                                  ))}
                                </ul>
                                <div className="mt-3 text-xs text-slate-500">{r.triage.rationale}</div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
