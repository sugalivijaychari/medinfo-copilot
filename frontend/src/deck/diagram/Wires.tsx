// The layer of a diagram that holds its arrows. It covers the whole canvas and comes
// before the boxes in a slide, so boxes and labels are painted over the lines.
import type { ReactNode } from "react";

export function Wires({ children }: { children: ReactNode }) {
  return <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">{children}</svg>;
}
