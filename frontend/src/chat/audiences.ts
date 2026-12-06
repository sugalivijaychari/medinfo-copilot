// The two audiences an answer can be written for, in the words of the chat's switch and the landing page.
import type { Audience } from "../types";

export const AUDIENCES: { id: Audience; label: string; note: string }[] = [
  { id: "hcp", label: "Healthcare professional", note: "Clinical language, exact figures" },
  { id: "patient", label: "Patient / caregiver", note: "Plain language, Medication Guide first" },
];
