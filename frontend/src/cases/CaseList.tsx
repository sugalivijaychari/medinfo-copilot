// The queue as a list, with a row of filters by review status above it.
import { useState } from "react";
import type { CaseRecord } from "../types";
import { KINDS, STATUSES, statusNamed } from "./vocabulary";

type Shown = "all" | CaseRecord["status"];

export function CaseList({
  cases,
  selected,
  onSelect,
}: {
  cases: CaseRecord[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [shown, setShown] = useState<Shown>("all");
  const listed = shown === "all" ? cases : cases.filter((record) => record.status === shown);
  const filters: { shown: Shown; label: string; count: number }[] = [
    { shown: "all", label: "All", count: cases.length },
    ...STATUSES.map((entry) => ({
      shown: entry.status,
      label: entry.label,
      count: cases.filter((record) => record.status === entry.status).length,
    })),
  ];
  return (
    <div className="flex w-[380px] shrink-0 flex-col border-r border-line bg-white">
      <div className="flex flex-wrap gap-1 border-b border-line px-4 py-3" role="tablist" aria-label="Filter by status">
        {filters.map((filter) => (
          <button
            key={filter.shown}
            role="tab"
            aria-selected={shown === filter.shown}
            onClick={() => setShown(filter.shown)}
            className={`cursor-pointer rounded-full px-2.5 py-1 text-xs transition ${
              shown === filter.shown ? "bg-ink font-medium text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {filter.label} <span className="tabular-nums opacity-70">{filter.count}</span>
          </button>
        ))}
      </div>
      <div className="scroll-slim flex-1 overflow-auto">
        {cases.length === 0 && (
          <p className="px-5 py-8 text-sm text-slate-500">
            No cases yet. Describe a side effect in the chat, or ask about an unapproved use, and it will appear here.
          </p>
        )}
        {cases.length > 0 && listed.length === 0 && <p className="px-5 py-8 text-sm text-slate-500">No case has this status.</p>}
        {listed.map((record) => (
          <button
            key={record.id}
            onClick={() => onSelect(record.id)}
            className={`block w-full cursor-pointer border-b border-line px-5 py-3 text-left transition ${
              record.id === selected ? "bg-accent-soft" : "hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${KINDS[record.kind].dot}`} />
              <span className="text-[13px] font-semibold text-ink">{record.id}</span>
              <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusNamed(record.status).chip}`}>
                {statusNamed(record.status).label}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {KINDS[record.kind].label}
              {record.product ? ` · ${record.product}` : ""}
            </div>
            <div className="mt-0.5 truncate text-xs text-slate-400">{record.source_text}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
