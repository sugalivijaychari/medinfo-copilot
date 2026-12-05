// What a safety reviewer sees on an adverse event case.
import type { CaseRecord } from "../types";
import { Card } from "./parts";

// The four things a report needs before it counts as a valid case.
const CRITERIA: [string, string][] = [
  ["patient", "Identifiable patient"],
  ["reporter", "Identifiable reporter"],
  ["suspect_product", "Suspect product"],
  ["event", "Adverse event"],
];


export function AdverseEventDetail({ record }: { record: CaseRecord }) {
  const p = record.payload;
  const row = (label: string, value?: string) => (
    <div className="flex gap-3 py-1 text-sm">
      <dt className="w-36 shrink-0 text-slate-500">{label}</dt>
      <dd className="text-slate-800">{value?.trim() ? value : <span className="text-slate-400">not stated</span>}</dd>
    </div>
  );
  return (
    <>
      <Card
        title="Minimum criteria for a valid case"
        aside={p.valid_case ? "All four present" : `Missing ${p.missing?.length ?? 0}`}
        asideTone={p.valid_case ? "text-emerald-700" : "text-amber-700"}
      >
        <div className="grid grid-cols-2 gap-2">
          {CRITERIA.map(([key, label]) => {
            const ok = !!p.criteria?.[key];
            return (
              <div key={key} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
                <span className="font-semibold">{ok ? "✓" : "?"}</span>
                {label}
              </div>
            );
          })}
        </div>
        {!!p.missing?.length && <p className="mt-2 text-xs text-slate-500">Follow up with the reporter for: {p.missing.join("; ")}.</p>}
      </Card>

      <Card title="Extracted details" aside="AI-extracted · verify against the verbatim report">
        <dl>
          {row("Suspect product", p.suspect_product)}
          {row("Event", p.event_description)}
          {row("Event terms", p.event_terms?.join(", "))}
          {row("Patient", p.patient_details)}
          {row("Reporter", p.reporter_type?.replace(/_/g, " "))}
          {row("Onset", p.onset)}
          {row("Outcome", p.outcome)}
          {row(
            "Seriousness",
            `${p.seriousness === "serious" ? "Serious" : p.seriousness === "non_serious" ? "Non-serious" : "Unknown"}${
              p.seriousness_criteria?.length ? ` (${p.seriousness_criteria.join(", ")})` : ""
            }`,
          )}
        </dl>
        {p.reporting_note && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{p.reporting_note}</p>}
      </Card>

      <Card title="Is the event described in the label?" aside="Automated text match · not a medical assessment">
        {!p.label_mentions?.length && <p className="text-sm text-slate-500">No event terms were extracted.</p>}
        {p.label_mentions?.map((m) => (
          <div key={m.term} className="flex gap-3 py-1 text-sm">
            <span className="w-36 shrink-0 font-medium text-slate-800">{m.term}</span>
            <span className="text-slate-700">
              {m.sections.length ? m.sections.join(" · ") : <span className="text-amber-700">not found in Boxed Warning, Warnings or Adverse Reactions</span>}
            </span>
          </div>
        ))}
      </Card>
    </>
  );
}
