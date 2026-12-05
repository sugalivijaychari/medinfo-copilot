// The background of a dark band: a faint grid that fades out, and a glow of the accent colour.
// Decoration only; it sits behind the band's content and takes no clicks.
import { useId } from "react";

const GLOW =
  "radial-gradient(55% 60% at 80% 0%, rgba(45, 212, 191, 0.18), transparent 70%), " +
  "radial-gradient(45% 45% at 0% 100%, rgba(99, 102, 241, 0.10), transparent 70%)";
const FADE = "radial-gradient(ellipse 75% 65% at 50% 0%, black, transparent)";
const GRID_STEP = 44; // pixels between the grid's lines

export function Backdrop() {
  // Several bands draw a grid, and each needs its own pattern id; React's ids hold colons.
  const pattern = `grid${useId().replace(/:/g, "")}`;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0" style={{ background: GLOW }} />
      <svg className="absolute inset-0 h-full w-full" style={{ maskImage: FADE, WebkitMaskImage: FADE }}>
        <defs>
          <pattern id={pattern} width={GRID_STEP} height={GRID_STEP} patternUnits="userSpaceOnUse">
            <path d={`M${GRID_STEP} 0H0V${GRID_STEP}`} fill="none" stroke="rgba(255, 255, 255, 0.06)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${pattern})`} />
      </svg>
    </div>
  );
}
