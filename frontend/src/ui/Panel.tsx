// A titled white card: the unit every screen is laid out in.
import type { ReactNode } from "react";

export function Panel({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: string; // one line under the title saying how to read what follows
  action?: ReactNode; // a link or button at the top right
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col rounded-xl border border-line bg-white">
      <div className="flex items-start gap-3 px-5 pb-3 pt-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
        </div>
        {action}
      </div>
      <div className="flex-1 px-5 pb-5">{children}</div>
    </section>
  );
}
