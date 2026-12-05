// The building blocks slides are made from. A slide is always laid out on a 1280 by 720
// stage, which DeckView scales to fit the screen, so sizes here are fixed on purpose.
import type { ReactNode } from "react";

export function Slide({
  section,
  title,
  lead,
  children,
}: {
  section: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex h-full w-full flex-col bg-paper px-16 pb-10 pt-12 text-ink">
      <div className="text-[14px] font-semibold uppercase tracking-[0.16em] text-accent">{section}</div>
      <h2 className="mt-2 text-[42px] font-semibold leading-[1.12] tracking-tight">{title}</h2>
      {lead && <p className="mt-3 max-w-[1040px] text-[21px] leading-snug text-slate-600">{lead}</p>}
      {/* The body sits in the middle of the space under the title, a little above centre. */}
      <div className="mt-6 flex min-h-0 flex-1 flex-col justify-center pb-5">
        <div>{children}</div>
      </div>
    </section>
  );
}

export function Card({
  title,
  children,
  accent,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  accent?: boolean; // a teal top edge, for the item a slide wants noticed first
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border bg-white p-5 ${accent ? "border-accent/40 border-t-4 border-t-accent" : "border-line"} ${className}`}>
      {title && <h3 className="text-[21px] font-semibold leading-snug text-ink">{title}</h3>}
      <div className={`text-[18px] leading-snug text-slate-600 ${title ? "mt-2" : ""}`}>{children}</div>
    </div>
  );
}

/** Steps in a row with arrows between them. */
export function Flow({ steps }: { steps: { name: string; text: string }[] }) {
  return (
    <div className="flex items-stretch gap-2">
      {steps.map((step, index) => (
        <div key={step.name} className="flex min-w-0 flex-1 items-stretch gap-2">
          <div className="flex-1 rounded-2xl border border-line bg-white p-4">
            <div className="text-[13px] font-semibold uppercase tracking-wider text-accent">Step {index + 1}</div>
            <div className="mt-0.5 text-[22px] font-semibold text-ink">{step.name}</div>
            <div className="mt-1.5 text-[17px] leading-snug text-slate-600">{step.text}</div>
          </div>
          {index < steps.length - 1 && <div className="flex items-center text-[26px] text-slate-400">→</div>}
        </div>
      ))}
    </div>
  );
}

export function Points({ items, size = 19 }: { items: ReactNode[]; size?: number }) {
  return (
    <ul className="space-y-2.5" style={{ fontSize: size }}>
      {items.map((item, index) => (
        <li key={index} className="flex gap-3 leading-snug text-slate-700">
          <span className="mt-[0.5em] h-2 w-2 shrink-0 rounded-full bg-accent" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** A short closing line across the bottom of a slide. */
export function Takeaway({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl bg-accent-soft px-6 py-4 text-[19px] leading-snug text-ink">{children}</div>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center justify-center rounded-lg bg-accent text-white" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" style={{ width: size / 2, height: size / 2 }} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </div>
  );
}

/** A few lines of code or data, shown in a fixed-width face on a dark panel. */
export function Code({ children, size = 15 }: { children: string; size?: number }) {
  return (
    <pre className="overflow-hidden rounded-xl bg-ink px-5 py-4 font-mono leading-[1.5] text-slate-100" style={{ fontSize: size }}>
      {children}
    </pre>
  );
}

/** A labelled box in a diagram. */
export function Box({
  name,
  detail,
  tone = "plain",
  className = "",
}: {
  name: string;
  detail?: string;
  tone?: "plain" | "accent" | "outside";
  className?: string;
}) {
  const look = {
    plain: "border-line bg-white",
    accent: "border-accent/50 bg-accent-soft",
    outside: "border-dashed border-slate-400 bg-transparent",
  }[tone];
  return (
    <div className={`rounded-xl border px-4 py-3 ${look} ${className}`}>
      <div className="text-[19px] font-semibold leading-tight text-ink">{name}</div>
      {detail && <div className="mt-1 text-[16px] leading-snug text-slate-600">{detail}</div>}
    </div>
  );
}
