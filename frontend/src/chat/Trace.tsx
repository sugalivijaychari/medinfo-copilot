// The four pipeline steps behind one answer, for showing how it was produced.
import type { ChatMessage } from "../types";
import { sectionLabel } from "./sectionLabel";

export function Trace({ message }: { message: ChatMessage }) {
  const tri = message.triage!;
  const done = message.done!;
  const step = "rounded-lg border border-line bg-white p-3";
  const head = "mb-1 flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500";
  return (
    <div className="mt-2 grid gap-2 text-xs text-slate-700">
      <div className={step}>
        <div className={head}>
          <span>1 · Intake triage</span>
          <span className="font-normal normal-case tracking-normal">{tri.engine ?? ""} · {tri.timing_ms ?? 0} ms</span>
        </div>
        <div>
          intent <b>{tri.intent}</b> · products <b>{tri.products.join(", ") || "none"}</b> · adverse event{" "}
          <b>{String(tri.adverse_event.detected)}</b> · emergency <b>{String(tri.emergency)}</b>
        </div>
        <div className="mt-1 text-slate-500">{tri.rationale}</div>
        <div className="mt-1 text-slate-500">Search query: “{tri.search_query}”</div>
      </div>
      <div className={step}>
        <div className={head}>
          <span>2 · Retrieval</span>
          <span className="font-normal normal-case tracking-normal">{message.retriever} · {message.retrievalMs ?? 0} ms</span>
        </div>
        {message.sources.length === 0 && <div className="text-slate-500">No passages retrieved for this turn.</div>}
        <table className="w-full">
          <tbody>
            {message.sources.map((s) => (
              <tr key={s.n} className={done.cited_sources.includes(s.n) ? "text-ink" : "text-slate-400"}>
                <td className="w-6 py-0.5 font-semibold">{s.n}</td>
                <td className="truncate py-0.5">{s.brand} · {sectionLabel(s)}</td>
                <td className="w-12 py-0.5 text-right">p. {s.page}</td>
                <td className="w-40 py-0.5 text-right tabular-nums">
                  BM25 #{s.bm25_rank ?? "–"} · dense #{s.dense_rank ?? "–"}
                </td>
                <td className="w-12 py-0.5 text-right">{done.cited_sources.includes(s.n) ? "cited" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={step}>
        <div className={head}>
          <span>3 · Grounded generation</span>
          <span className="font-normal normal-case tracking-normal">{done.timings.generation_ms ?? 0} ms</span>
        </div>
        model <b>{done.model || "n/a"}</b> · {done.input_tokens.toLocaleString()} tokens in · {done.output_tokens.toLocaleString()} out ·
        stop reason <b>{done.stop_reason}</b>
      </div>
      <div className={step}>
        <div className={head}>
          <span>4 · Audit</span>
          <span className="font-normal normal-case tracking-normal">{(done.latency_ms / 1000).toFixed(1)} s total</span>
        </div>
        Recorded as audit entry <b>#{done.audit_id}</b> with the question, routing decision, retrieved passages, answer and
        citations.
      </div>
    </div>
  );
}
