// The chat half of the product picture: the question, the cited answer, and the source it cites.
// It is drawn with the same classes as the real chat, so the picture looks like what a visitor gets.
import { AUDIENCES } from "../chat/audiences";
import { Logo } from "../ui/Logo";
import { EXAMPLE } from "./example";
import { Marker } from "./Marker";

// A citation chip as chat/AnswerText.tsx draws it, without the button.
const CHIP =
  "mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-md bg-accent-soft " +
  "px-1 align-middle text-[11px] font-semibold text-accent ring-1 ring-accent/25";

export function PreviewChat() {
  return (
    <div className="space-y-5 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="hidden text-[13px] font-semibold text-ink sm:inline">Ask a question</span>
        <span className="flex rounded-lg bg-slate-100 p-0.5 text-[11px]">
          {AUDIENCES.map((audience, index) => (
            <span key={audience.id} className={index === 0 ? "rounded-md bg-white px-2.5 py-1 font-medium text-ink shadow-sm" : "px-2.5 py-1 text-slate-500"}>
              {audience.label}
            </span>
          ))}
        </span>
      </div>

      <div className="flex items-center justify-end gap-2.5">
        <Marker n={1} />
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[13.5px] leading-relaxed text-white">
          {EXAMPLE.question}
        </p>
      </div>

      <div className="flex gap-3">
        <Logo size={28} />
        <div className="min-w-0 flex-1 space-y-2.5 text-[13.5px] leading-relaxed text-ink">
          <p>
            {EXAMPLE.usual}
            <span className={CHIP}>1</span>
          </p>
          <p>
            {EXAMPLE.reduced}
            <span className={CHIP}>1</span> <Marker n={2} />
          </p>
          <ul className="list-disc space-y-1 pl-5 marker:text-slate-400">
            {EXAMPLE.characteristics.map((characteristic) => (
              <li key={characteristic}>{characteristic}</li>
            ))}
          </ul>
          <div className="pt-1.5">
            <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              Sources · 1 cited of 8 retrieved
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-line bg-white px-3 py-2">
              <span className="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-md bg-accent-soft px-1 text-[11px] font-semibold text-accent">
                1
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium text-ink">
                  {EXAMPLE.brand} <span className="font-normal text-slate-500">· {EXAMPLE.section}</span>
                </span>
                <span className="block truncate text-[11.5px] text-slate-500">{EXAMPLE.quote}</span>
              </span>
              <span className="shrink-0 pt-0.5 text-[11px] text-accent">p. {EXAMPLE.page} →</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
