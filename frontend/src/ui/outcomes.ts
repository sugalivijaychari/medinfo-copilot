// What became of a message, in the words and colours every screen uses for it.
import type { AuditRow, Outcome } from "../types";

export const OUTCOMES: Record<Outcome, { label: string; chip: string; bar: string }> = {
  label_question: { label: "Answered from the label", chip: "bg-accent-soft text-accent", bar: "bg-accent" },
  off_label: { label: "Sent to Medical Information", chip: "bg-indigo-100 text-indigo-900", bar: "bg-accent" },
  out_of_scope: { label: "Outside the labels", chip: "bg-slate-200 text-slate-700", bar: "bg-accent" },
  chitchat: { label: "Small talk", chip: "bg-slate-100 text-slate-600", bar: "bg-accent" },
  // Red is kept for failure alone, so it is never mistaken for one more category.
  failed: { label: "Ended with an error", chip: "bg-red-100 text-red-900", bar: "bg-red-600" },
};

/** The same rule the server counts by: a turn that ended with an error failed, whatever it asked. */
export function outcomeOf(row: Pick<AuditRow, "stop_reason" | "triage">): Outcome {
  return row.stop_reason === "error" || !row.triage ? "failed" : row.triage.intent;
}
