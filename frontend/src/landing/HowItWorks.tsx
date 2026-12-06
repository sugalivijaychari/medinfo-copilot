// Section: the five steps every question goes through, and which of them the model does. The
// steps and their events are those of backend/app/pipeline.py; the colours are the slides'.
import { Icon, type IconName } from "../ui/Icon";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

const WHO = {
  model: { name: "Language model", dot: "bg-violet-600", tile: "bg-violet-50 text-violet-700 ring-violet-200" },
  code: { name: "Our code", dot: "bg-teal-600", tile: "bg-accent-soft text-accent ring-teal-200" },
};

const STEPS: { name: string; does: string; who: keyof typeof WHO; icon: IconName; event: string }[] = [
  {
    name: "Screen",
    does: "The model fills in a fixed form about the message: what it asks, which products, any side effect.",
    who: "model",
    icon: "clipboard",
    event: "triage",
  },
  { name: "Route", does: "Plain code opens the cases the form obliges. The model cannot skip this.", who: "code", icon: "branch", event: "case" },
  { name: "Retrieve", does: "Search finds the label passages that best match the question.", who: "code", icon: "search", event: "sources" },
  { name: "Answer", does: "The model writes only from those passages and cites each claim.", who: "model", icon: "chat", event: "text · citation" },
  { name: "Record", does: "The whole turn is saved to the audit trail for review.", who: "code", icon: "database", event: "done" },
];

// The arrow between two steps: under a step while they stack, beside it once they sit in a row.
const CONNECTOR =
  "absolute -bottom-5 left-1/2 z-10 flex h-6 w-6 -translate-x-1/2 rotate-90 items-center justify-center rounded-full " +
  "bg-white text-slate-400 ring-1 ring-line lg:-right-5 lg:bottom-auto lg:left-auto lg:top-1/2 lg:-translate-y-1/2 " +
  "lg:translate-x-0 lg:rotate-0";

export function HowItWorks() {
  return (
    <Section id="how-it-works" surface="white">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading
          id="how-it-works-title"
          kicker="How it works"
          title="Five fixed steps for every question"
          text="The model works twice. Ordinary code does the rest, including the compliance decision."
        />
        <div className="flex gap-5 text-xs text-slate-600" aria-label="Key">
          {Object.values(WHO).map((who) => (
            <span key={who.name} className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${who.dot}`} /> {who.name}
            </span>
          ))}
        </div>
      </div>
      <ol className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-5 lg:gap-4">
        {STEPS.map((step, index) => (
          <li key={step.name} className="relative flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-400">Step {index + 1}</span>
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <span className={`h-1.5 w-1.5 rounded-full ${WHO[step.who].dot}`} />
                {WHO[step.who].name}
              </span>
            </div>
            <span className={`mt-4 flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${WHO[step.who].tile}`}>
              <Icon name={step.icon} />
            </span>
            <h3 className="mt-4 text-lg font-semibold text-ink">{step.name}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">{step.does}</p>
            <div className="mt-4 border-t border-line pt-3 text-[11px] text-slate-500">
              Event <code className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-ink">{step.event}</code>
            </div>
            {index < STEPS.length - 1 && (
              <span aria-hidden="true" className={CONNECTOR}>
                <Icon name="arrow" size={12} />
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-10 text-center text-[15px] leading-relaxed text-slate-600">
        The compliance decision is step 2: ordinary code between the two model calls, where the model cannot skip it.
        <br className="hidden sm:block" /> The browser receives an event as each step happens, so the answer appears as it
        is written.
      </p>
    </Section>
  );
}
