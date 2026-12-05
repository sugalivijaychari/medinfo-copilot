// The names and colours of each kind of case and each review status, shared by every screen that shows them.
import type { CaseRecord } from "../types";

export const KINDS: Record<CaseRecord["kind"], { label: string; dot: string }> = {
  adverse_event: { label: "Adverse event", dot: "bg-amber-500" },
  mi_request: { label: "Medical Information request", dot: "bg-indigo-500" },
  product_complaint: { label: "Product quality complaint", dot: "bg-slate-500" },
};

// In the order a case moves through review.
export const STATUSES: { status: CaseRecord["status"]; label: string; chip: string }[] = [
  { status: "new", label: "New", chip: "bg-amber-100 text-amber-900" },
  { status: "in_review", label: "In review", chip: "bg-sky-100 text-sky-900" },
  { status: "submitted", label: "Submitted", chip: "bg-emerald-100 text-emerald-900" },
  { status: "closed", label: "Closed", chip: "bg-slate-200 text-slate-700" },
];

// The four things a report needs before it counts as a valid adverse event case, as routing.py checks them.
export const CRITERIA: [string, string][] = [
  ["patient", "Identifiable patient"],
  ["reporter", "Identifiable reporter"],
  ["suspect_product", "Suspect product"],
  ["event", "Adverse event"],
];

export function statusNamed(status: CaseRecord["status"]) {
  return STATUSES.find((entry) => entry.status === status) ?? STATUSES[0];
}
