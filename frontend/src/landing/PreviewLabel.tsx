// The label half of the product picture: the page a chip opens, with the cited lines marked the
// way the viewer marks them (library/PdfPanel.tsx).
import { EXAMPLE } from "./example";
import { Marker } from "./Marker";

// The page drawn as lines of text: each line's width in percent of the page.
const LINES = [42, 100, 96, 100, 98, 100, 72, 94, 100, 48, 100, 97, 88, 100, 64];
const HEADINGS = [0, 9]; // drawn darker, as the headings on the page are
const CITED = [3, 4, 5, 6]; // the quote falls in four rectangles on page 2

export function PreviewLabel() {
  return (
    <div className="flex h-full flex-col bg-slate-50">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-3">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-ink">
            {EXAMPLE.brand} ({EXAMPLE.generic})
          </div>
          <div className="truncate text-[11px] text-slate-500">{EXAMPLE.section}</div>
        </div>
        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] tabular-nums text-slate-600">
          {EXAMPLE.page} / {EXAMPLE.pages}
        </span>
      </div>
      <div className="border-b border-line bg-amber-50/70 px-5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-amber-800">
            Cited passage · page {EXAMPLE.page}
          </span>
          <Marker n={3} />
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-amber-950">“{EXAMPLE.quote}”</p>
      </div>
      <div className="hidden flex-1 items-start justify-center p-6 sm:flex">
        <div className="w-full max-w-[320px] space-y-2.5 rounded-md bg-white p-6 shadow-sm ring-1 ring-line">
          {LINES.map((width, line) => (
            <div
              key={line}
              className={`relative h-1.5 rounded-full ${HEADINGS.includes(line) ? "bg-slate-400" : "bg-slate-200"}`}
              style={{ width: `${width}%` }}
            >
              {CITED.includes(line) && <span className="absolute -inset-x-1 -inset-y-1 rounded-sm bg-yellow-300/60 mix-blend-multiply" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
