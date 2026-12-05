// The strip at the top of every screen: what the screen is, in one line, and its controls.
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode; // the screen's own controls, shown on the right
}) {
  return (
    <header className="flex min-h-[64px] shrink-0 items-center gap-4 border-b border-line bg-white px-8 py-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-[17px] font-semibold leading-tight text-ink">{title}</h1>
        <p className="mt-0.5 truncate text-[13px] text-slate-500">{description}</p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
}
