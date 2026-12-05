// The notice shown in the chat when a message opened a case.
import type { CaseRecord } from "../types";

export function CaseBanner({ record, onOpen }: { record: CaseRecord; onOpen: () => void }) {
  const p = record.payload;
  const tone =
    record.kind === "adverse_event"
      ? "border-amber-300 bg-amber-50 text-amber-950"
      : record.kind === "mi_request"
        ? "border-indigo-200 bg-indigo-50 text-indigo-950"
        : "border-slate-300 bg-slate-50 text-slate-900";
  const met = p.criteria ? Object.values(p.criteria).filter(Boolean).length : 0;
  return (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${tone}`}>
      <div className="min-w-0 flex-1">
        {record.kind === "adverse_event" && (
          <>
            <strong className="font-semibold">Possible adverse event captured</strong> · {record.id}
            <div className="mt-0.5 text-xs opacity-80">
              {met}/4 minimum reporting criteria ·{" "}
              {p.seriousness === "serious" ? "flagged serious" : p.seriousness === "non_serious" ? "non-serious" : "seriousness unknown"}
              {p.event_terms?.length ? ` · ${p.event_terms.join(", ")}` : ""} · queued for Drug Safety review
            </div>
          </>
        )}
        {record.kind === "mi_request" && (
          <>
            <strong className="font-semibold">Off-label question routed to Medical Information</strong> · {record.id}
            {p.reason && <div className="mt-0.5 text-xs opacity-80">{p.reason}</div>}
          </>
        )}
        {record.kind === "product_complaint" && (
          <>
            <strong className="font-semibold">Product quality complaint logged</strong> · {record.id}
          </>
        )}
      </div>
      <button onClick={onOpen} className="shrink-0 cursor-pointer rounded-md bg-white/70 px-2.5 py-1 text-xs font-medium ring-1 ring-black/10 hover:bg-white">
        Open case
      </button>
    </div>
  );
}
