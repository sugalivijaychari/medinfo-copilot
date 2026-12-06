// What the server is doing with a label being added, step by step, so a long label never looks stuck.
import type { UploadStep } from "../types";

function describe(step: UploadStep | null): string {
  if (!step) return "Sending the file";
  if (step.stage === "reading") return "Reading the PDF";
  if (step.stage === "embedding") return `Embedding passages, ${step.done ?? 0} of ${step.total ?? 0}`;
  return "Updating the search index";
}

export function UploadStatus({ file, step }: { file: string; step: UploadStep | null }) {
  const embedding = step?.stage === "embedding" && step.total ? step : null;
  return (
    <div className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-slate-700">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
        <span className="min-w-0 truncate font-medium text-ink">{file}</span>
        <span className="shrink-0 text-slate-500">{describe(step)}…</span>
      </div>
      {embedding && (
        <div
          role="progressbar"
          aria-label="Passages embedded"
          aria-valuemin={0}
          aria-valuemax={embedding.total ?? 0}
          aria-valuenow={embedding.done ?? 0}
          className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${(100 * (embedding.done ?? 0)) / (embedding.total ?? 1)}%` }}
          />
        </div>
      )}
    </div>
  );
}
