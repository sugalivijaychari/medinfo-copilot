// One large figure with a line saying what it counts.
import type { Point } from "./geometry";

export function Stat({ at, size, value, label }: { at: Point; size: Point; value: string | number; label: string }) {
  return (
    <div
      className="absolute flex flex-col justify-center rounded-2xl border border-line bg-white px-4"
      style={{ left: at[0], top: at[1], width: size[0], height: size[1] }}
    >
      <div className="text-[40px] font-semibold leading-none tabular-nums text-ink">{value}</div>
      <div className="mt-2 text-[15px] leading-snug text-slate-600">{label}</div>
    </div>
  );
}
