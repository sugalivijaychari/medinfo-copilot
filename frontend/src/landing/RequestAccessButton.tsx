// A button that brings the access card into view and puts the cursor in its first field.
import type { ReactNode } from "react";
import { scrollToSection } from "./scrollToSection";
import { ACCESS_CARD, FIRST_FIELD } from "./sections";

export function RequestAccessButton({ className, children = "Request access" }: { className: string; children?: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => scrollToSection(ACCESS_CARD, FIRST_FIELD)}>
      {children}
    </button>
  );
}
