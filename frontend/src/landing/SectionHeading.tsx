// The opening of a section: a kicker, a title that states the point, and one line that supports it.
import type { ReactNode } from "react";

export function SectionHeading({
  id,
  kicker,
  title,
  text,
  dark = false,
  centred = false,
}: {
  id: string;
  kicker: string;
  title: string;
  text?: ReactNode;
  dark?: boolean;
  centred?: boolean;
}) {
  return (
    <div className={centred ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${dark ? "text-teal-300" : "text-accent"}`}>{kicker}</p>
      <h2 id={id} className={`mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl ${dark ? "text-white" : "text-ink"}`}>
        {title}
      </h2>
      {text && <p className={`mt-4 text-lg leading-relaxed ${dark ? "text-slate-300" : "text-slate-600"}`}>{text}</p>}
    </div>
  );
}
