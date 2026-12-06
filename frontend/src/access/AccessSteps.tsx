// The three steps to access, with the visitor's place among them.
import { Icon } from "../ui/Icon";

const STEPS = ["Your details", "Verify email", "Approval"];

export function AccessSteps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Steps to access">
      {STEPS.map((name, index) => {
        const done = index < current;
        const here = index === current;
        const mark = done
          ? "bg-accent text-white"
          : here
            ? "bg-accent-soft text-accent ring-1 ring-accent/40"
            : "bg-slate-100 text-slate-400";
        return (
          <li key={name} aria-current={here ? "step" : undefined} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${mark}`}>
              {done ? <Icon name="check" size={13} /> : index + 1}
            </span>
            <span
              className={`whitespace-nowrap text-xs ${here ? "font-semibold text-ink" : "hidden text-slate-500 sm:inline"}`}
            >
              {name}
            </span>
            {index < STEPS.length - 1 && <span className={`h-px min-w-3 flex-1 ${done ? "bg-accent/50" : "bg-line"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
