// The frame of the access card: where the visitor is in the steps, a title, what to do next,
// and how their details are used.
import type { ReactNode } from "react";
import { Icon } from "../ui/Icon";
import { AccessSteps } from "./AccessSteps";

export function CardFrame({ step, title, children }: { step: number | null; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-6 text-ink shadow-2xl shadow-black/40 ring-1 ring-white/10 sm:p-7">
      {step !== null && (
        <div className="mb-6">
          <AccessSteps current={step} />
        </div>
      )}
      <h2 className="text-xl font-semibold tracking-tight text-ink">{title}</h2>
      <div className="mt-1.5 text-sm leading-relaxed text-slate-600">{children}</div>
      <p className="mt-6 flex items-start gap-2 border-t border-line pt-4 text-xs leading-relaxed text-slate-500">
        <Icon name="lock" size={14} />
        Your name, email and company are used to approve your access and are not shared.
      </p>
    </div>
  );
}
