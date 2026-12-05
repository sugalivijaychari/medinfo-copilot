// The label passages an answer cited, each opening the PDF at its page.
import type { Source } from "../types";
import { sectionLabel } from "./sectionLabel";

export function SourceList({
  cited,
  retrievedCount,
  onOpen,
}: {
  cited: Source[];
  retrievedCount: number;
  onOpen: (source: Source) => void;
}) {
  if (cited.length === 0) return null;
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Sources · {cited.length} cited of {retrievedCount} retrieved
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
        {cited.map((source) => (
          <button
            key={source.n}
            onClick={() => onOpen(source)}
            className="group flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-white px-3 py-2 text-left transition hover:border-accent/50 hover:shadow-sm"
          >
            <span className="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-md bg-accent-soft px-1 text-[11px] font-semibold text-accent">
              {source.n}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">
                {source.brand} <span className="font-normal text-slate-500">· {sectionLabel(source)}</span>
              </span>
              <span className="block truncate text-xs text-slate-500">{source.snippet}</span>
            </span>
            <span className="shrink-0 pt-0.5 text-xs text-slate-400 group-hover:text-accent">p. {source.page} →</span>
          </button>
        ))}
      </div>
    </div>
  );
}
