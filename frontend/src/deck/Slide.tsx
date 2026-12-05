// The frame every light slide shares, laid out on the 1280 by 720 stage that DeckView
// scales to the screen. A slide makes one point: the title states it as a sentence, the
// diagram under it is the evidence, and one optional line below adds the consequence.
// What the presenter says beyond that lives in notes.ts.
import type { ReactNode } from "react";
import { Legend, type Tone } from "./diagram";

export function Slide({
  section,
  title,
  legend,
  caption,
  children,
}: {
  section: string;
  title: string;
  legend?: Tone[]; // the colours this slide's diagram uses, explained at the top right
  caption?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex h-full w-full flex-col bg-paper px-16 pb-8 pt-10 text-ink">
      <div className="flex h-6 items-center justify-between">
        <div className="text-[14px] font-semibold uppercase tracking-[0.16em] text-accent">{section}</div>
        {legend && <Legend tones={legend} />}
      </div>
      <h2 className="mt-1.5 text-[38px] font-semibold leading-[1.15] tracking-tight">{title}</h2>
      <div className="flex min-h-0 flex-1 flex-col justify-center">{children}</div>
      {caption && <p className="text-center text-[18px] leading-snug text-slate-600">{caption}</p>}
    </section>
  );
}
