// One card of the features grid: a small picture of the screen above what that screen does.
// The picture is decoration; the title and text say everything it shows.
import type { ReactNode } from "react";
import { Icon, type IconName } from "../ui/Icon";

export function FeatureCard({
  icon,
  title,
  text,
  wide = false,
  children,
}: {
  icon: IconName;
  title: string;
  text: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <li className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm ${wide ? "md:col-span-2" : ""}`}>
      <div aria-hidden="true" className="flex flex-1 items-center bg-linear-to-b from-slate-50 to-white px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="w-full">{children}</div>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon name={icon} size={17} />
          </span>
          <h3 className="font-semibold text-ink">{title}</h3>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{text}</p>
      </div>
    </li>
  );
}
