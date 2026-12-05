// The fixed-size area a diagram is drawn on. Boxes, zones and labels are placed by their
// distance in pixels from its top-left corner; DeckView scales the whole slide to the screen.
import type { ReactNode } from "react";

export const CANVAS_WIDTH = 1152; // the slide's 1280 pixels less its side margins

export function Canvas({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div className="relative mx-auto shrink-0" style={{ width: CANVAS_WIDTH, height }}>
      {children}
    </div>
  );
}
