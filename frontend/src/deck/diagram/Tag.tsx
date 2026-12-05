// A short label on a diagram, centred on a point: the words on an arrow, or a heading
// over a column. On the slide's own background it hides the line that runs behind it.
import type { ReactNode } from "react";
import type { Point } from "./geometry";

export function Tag({
  at,
  children,
  plain = false,
  strong = false,
}: {
  at: Point;
  children: ReactNode;
  plain?: boolean; // no background, for a label that sits inside a tinted zone
  strong?: boolean; // a heading rather than a remark
}) {
  return (
    <div
      className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-1.5 leading-tight ${plain ? "" : "bg-paper"} ${
        strong ? "text-[15px] font-semibold text-ink" : "text-[14px] text-slate-600"
      }`}
      style={{ left: at[0], top: at[1] }}
    >
      {children}
    </div>
  );
}
