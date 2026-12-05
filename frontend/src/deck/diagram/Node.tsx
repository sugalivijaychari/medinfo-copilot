// A box in a diagram: a small heading above it (the kicker), a title with an optional
// icon, and a line of detail. Its colour says what kind of thing it is (see tones.ts).
import type { ReactNode } from "react";
import type { Point } from "./geometry";
import { Icon, type IconName } from "../../ui/Icon";
import { TONES, type Tone } from "./tones";

export function Node({
  at,
  size,
  tone = "plain",
  kicker,
  title,
  sub,
  icon,
  align = "center",
  children,
}: {
  at: Point;
  size: Point;
  tone?: Tone;
  kicker?: string;
  title?: string;
  sub?: ReactNode;
  icon?: IconName;
  align?: "center" | "left";
  children?: ReactNode; // anything a title and a line of detail cannot say, such as a quotation
}) {
  const look = TONES[tone];
  return (
    <div
      className={`absolute flex flex-col justify-center rounded-xl px-3.5 ${
        align === "center" ? "items-center text-center" : "items-start text-left"
      }`}
      style={{
        left: at[0],
        top: at[1],
        width: size[0],
        height: size[1],
        background: look.fill,
        border: `2px ${look.dashed ? "dashed" : "solid"} ${look.stroke}`,
      }}
    >
      {kicker && (
        <div className="mb-0.5 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">{kicker}</div>
      )}
      {title && (
        <div className="flex items-center gap-2 text-[18px] font-semibold leading-tight text-ink">
          {icon && <Icon name={icon} colour={look.stroke} />}
          <span>{title}</span>
        </div>
      )}
      {sub && <div className="mt-1 text-[14.5px] leading-snug text-slate-600">{sub}</div>}
      {children}
    </div>
  );
}
