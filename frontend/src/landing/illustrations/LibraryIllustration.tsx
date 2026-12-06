// A label as the library reads it: the numbered sections every prescribing information shares,
// found in order, each a place a citation can point to. Section names only, no product's facts.
import { Icon } from "../../ui/Icon";

const SECTIONS = [
  ["1", "Indications and Usage"],
  ["2", "Dosage and Administration"],
  ["4", "Contraindications"],
  ["5", "Warnings and Precautions"],
  ["6", "Adverse Reactions"],
];

export function LibraryIllustration() {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-line">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Icon name="document" size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] font-medium text-ink">Prescribing information</span>
          <span className="block text-[11px] text-slate-500">PDF from the FDA label</span>
        </span>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-medium text-emerald-900">Recognised</span>
      </div>
      <ol className="mt-3 space-y-1">
        {SECTIONS.map(([number, name]) => (
          <li key={number} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-[11.5px] text-slate-700 odd:bg-slate-50">
            <span className="w-5 text-right font-mono text-[10.5px] text-slate-400">{number}</span>
            {name}
          </li>
        ))}
        <li className="px-1.5 text-[11.5px] text-slate-400">…</li>
      </ol>
    </div>
  );
}
