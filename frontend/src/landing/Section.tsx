// One band of the landing page. Every section has the same width, spacing and scroll offset,
// and is named by its heading, whose id is the section's id followed by "-title".
import type { ReactNode } from "react";
import type { SectionId } from "./sections";

const SURFACES = { paper: "bg-paper text-ink", white: "bg-white text-ink", dark: "bg-ink text-white" };

export function Section({ id, surface, children }: { id: SectionId; surface: keyof typeof SURFACES; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className={`relative isolate scroll-mt-16 overflow-hidden py-20 outline-none sm:py-24 ${SURFACES[surface]}`}
    >
      <div className="mx-auto max-w-6xl px-6">{children}</div>
    </section>
  );
}
