// "§5.2 Warnings and Precautions › Bleeding" for a numbered section, the plain title otherwise.
import type { Source } from "../types";

export function sectionLabel(s: Pick<Source, "section_no" | "section_title">): string {
  if (!s.section_no) return "Document";
  if (/^\d/.test(s.section_no)) return `§${s.section_no} ${s.section_title}`;
  return s.section_title;
}
