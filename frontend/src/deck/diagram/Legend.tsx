// The key to a diagram's colours, shown at the top right of a slide.
import { TONES, type Tone } from "./tones";

export function Legend({ tones }: { tones: Tone[] }) {
  return (
    <div className="flex items-center gap-4">
      {tones.map((tone) => (
        <div key={tone} className="flex items-center gap-1.5 text-[14px] text-slate-600">
          <span
            className="h-3.5 w-3.5 rounded"
            style={{
              background: TONES[tone].fill,
              border: `2px ${TONES[tone].dashed ? "dashed" : "solid"} ${TONES[tone].stroke}`,
            }}
          />
          {TONES[tone].name}
        </div>
      ))}
    </div>
  );
}
