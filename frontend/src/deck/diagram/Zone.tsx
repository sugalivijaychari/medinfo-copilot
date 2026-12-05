// A dashed boundary around the boxes that belong together, such as one process or one
// server, with its name in the top-left corner. Zones come first in a slide, under the arrows.
import type { Point } from "./geometry";
import { TONES, type Tone } from "./tones";

const NEUTRAL_BORDER = "#94a3b8";
const FAINT = "66"; // how see-through a tinted zone is, as the last two digits of a hex colour

export function Zone({ at, size, label, tone }: { at: Point; size: Point; label: string; tone?: Tone }) {
  const look = tone ? TONES[tone] : undefined;
  return (
    <div
      className="absolute rounded-2xl"
      style={{
        left: at[0],
        top: at[1],
        width: size[0],
        height: size[1],
        border: `1.5px dashed ${look ? look.stroke : NEUTRAL_BORDER}`,
        background: look ? `${look.fill}${FAINT}` : "rgba(255, 255, 255, 0.5)",
      }}
    >
      <div className="absolute left-3.5 top-2 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
        {label}
      </div>
    </div>
  );
}
