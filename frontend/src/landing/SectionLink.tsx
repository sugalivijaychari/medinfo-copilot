// A link to part of the landing page that scrolls there instead of changing the address.
import type { ReactNode } from "react";
import { scrollToSection } from "./scrollToSection";

export function SectionLink({ to, className, children }: { to: string; className: string; children: ReactNode }) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        scrollToSection(to);
      }}
    >
      {children}
    </a>
  );
}
