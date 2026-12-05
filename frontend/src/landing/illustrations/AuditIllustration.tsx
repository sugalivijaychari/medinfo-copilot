// The audit trail in miniature: invented questions and what became of each, in the app's own words.
import type { Outcome } from "../../types";
import { OutcomeChip } from "../../ui/OutcomeChip";

const TURNS: { question: string; outcome: Outcome }[] = [
  { question: "What is the dose of Eliquis for atrial fibrillation?", outcome: "label_question" },
  { question: "Can Eliquis be used to prevent migraines?", outcome: "off_label" },
  { question: "Thanks, that helps.", outcome: "chitchat" },
];

export function AuditIllustration() {
  return (
    <div className="rounded-xl bg-white shadow-sm ring-1 ring-line">
      <div className="border-b border-line px-4 py-2.5 text-xs font-semibold text-ink">Audit trail</div>
      <ul className="divide-y divide-line">
        {TURNS.map((turn) => (
          <li key={turn.question} className="space-y-1.5 px-4 py-2.5">
            <span className="block truncate text-[11.5px] text-slate-700">{turn.question}</span>
            <OutcomeChip outcome={turn.outcome} />
          </li>
        ))}
      </ul>
    </div>
  );
}
