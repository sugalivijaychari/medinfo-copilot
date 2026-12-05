// Small building blocks shared by the case screens.
import type { ReactNode } from "react";

export function Card({ title, aside, asideTone, children }: { title: string; aside?: string; asideTone?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-4">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</h3>
        {aside && <span className={`text-xs ${asideTone ?? "text-slate-400"}`}>{aside}</span>}
      </div>
      {children}
    </section>
  );
}


export function Action({ children, onClick, primary }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-medium transition ${
        primary ? "bg-accent text-white hover:brightness-110" : "border border-line bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}
