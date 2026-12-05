// The public page: what the product does, how an answer is produced, and the access card.
import { API_REFERENCE } from "../api";
import { DECK_ROUTE } from "../route";
import type { AccessState } from "../types";
import { AccessCard } from "./AccessCard";

const CAPABILITIES = [
  {
    title: "Answers only from the approved label",
    text: "Every sentence is drawn from the uploaded prescribing information. If the label does not say it, the assistant says so.",
  },
  {
    title: "Every claim opens its source",
    text: "A numbered chip after each claim opens the PDF on the right page with the passage highlighted.",
  },
  {
    title: "Side effects are captured, not lost",
    text: "A described reaction opens an adverse event case with the four minimum reporting criteria, for a person to review.",
  },
  {
    title: "Off-label questions go to people",
    text: "Questions about unapproved uses are not answered. They are routed to Medical Information with the reason.",
  },
];

const STEPS = [
  { name: "Screen", text: "The message is classified and any safety information is extracted." },
  { name: "Route", text: "Plain code opens the cases the message obliges." },
  { name: "Retrieve", text: "Keyword and meaning search find the label passages." },
  { name: "Answer", text: "The answer is written from those passages, with citations." },
  { name: "Record", text: "The whole turn is written to an audit trail." },
];

const HEADER_LINK =
  "rounded-lg border border-line bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink transition hover:border-accent/50 hover:text-accent";

const BUILT_WITH = ["Python · FastAPI", "React · TypeScript", "Claude API with citations", "BM25 + embeddings", "AWS · Terraform"];

export function LandingPage({
  state,
  onState,
  onStartAgain,
}: {
  state: AccessState;
  onState: (state: AccessState) => void;
  onStartAgain: () => void;
}) {
  return (
    <div className="scroll-slim h-full overflow-auto bg-paper">
      <header className="mx-auto flex max-w-6xl items-center gap-2.5 px-6 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
        <span className="text-[15px] font-semibold text-ink">MedInfo Copilot</span>
        <nav className="ml-auto flex items-center gap-2">
          <a href={DECK_ROUTE} className={HEADER_LINK}>
            Presentation
          </a>
          <a href={API_REFERENCE} className={HEADER_LINK}>
            API reference
          </a>
          <span className="ml-2 hidden text-xs text-slate-500 sm:inline">A demonstration project</span>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-start gap-10 px-6 pb-14 pt-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Medical information assistant</p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">
            Drug label answers you can trace to the page.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
            Ask about dosing, warnings or interactions. The assistant answers only from FDA-approved labeling, shows the
            exact passage behind every claim, and hands side-effect reports and off-label questions to people.
          </p>
          <ol className="mt-9 grid gap-2 sm:grid-cols-5">
            {STEPS.map((step, index) => (
              <li key={step.name} className="rounded-xl border border-line bg-white p-3">
                <div className="text-[11px] font-semibold text-accent">
                  {index + 1} · {step.name}
                </div>
                <div className="mt-1 text-xs leading-snug text-slate-600">{step.text}</div>
              </li>
            ))}
          </ol>
        </div>
        <AccessCard state={state} onState={onState} onStartAgain={onStartAgain} />
      </section>

      <section className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-6 py-12 sm:grid-cols-2">
          {CAPABILITIES.map((capability) => (
            <div key={capability.title}>
              <h3 className="text-base font-semibold text-ink">{capability.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{capability.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap gap-2">
          {BUILT_WITH.map((item) => (
            <span key={item} className="rounded-full border border-line bg-white px-3 py-1 text-xs text-slate-600">
              {item}
            </span>
          ))}
        </div>
        <p className="mt-5 max-w-3xl text-xs leading-relaxed text-slate-500">
          Demonstration only. Not affiliated with or endorsed by any manufacturer, and not medical advice. Uses public
          labels only. Your name, email and company are used to approve your access and are not shared.
        </p>
      </footer>
    </div>
  );
}
