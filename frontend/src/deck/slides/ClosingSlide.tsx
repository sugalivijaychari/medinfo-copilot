// Slide 15: what the demo does not do, and how to try it.
import { HOME_ROUTE } from "../../route";
import { Logo } from "../parts";

const LIMITS = [
  "Tables are read as running text, so an answer that depends on one table cell is the weakest kind.",
  "The evaluation set is 18 questions. A real one needs hundreds, reviewed by clinicians.",
  "One server and a file database: no failover and no backups.",
  "“Submit to Drug Safety” is simulated. Real use needs a connection to a safety database, sign-on, and formal validation.",
];

const TO_TRY = [
  "Request access on the home page. Approval is by hand.",
  "Ask a dosing question, then click a numbered chip.",
  "Ask about a use the drug is not approved for.",
  "Describe a side effect, then open the Safety queue.",
  "Open “Show how this answer was produced”.",
];

const REPOSITORY = "github.com/sugalivijaychari/medinfo-copilot";

export function ClosingSlide() {
  return (
    <section className="flex h-full w-full flex-col bg-ink px-16 pb-10 pt-12 text-white">
      <div className="text-[14px] font-semibold uppercase tracking-[0.16em] text-teal-300">Limits and next steps</div>
      <h2 className="mt-2 text-[42px] font-semibold leading-[1.12] tracking-tight">What it does not do yet, and how to try it</h2>
      <div className="mt-8 grid flex-1 grid-cols-2 gap-10">
        <div>
          <h3 className="text-[20px] font-semibold text-teal-300">Honest limits</h3>
          <ul className="mt-3 space-y-3">
            {LIMITS.map((limit) => (
              <li key={limit} className="flex gap-3 text-[17px] leading-snug text-slate-200">
                <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-teal-300" />
                {limit}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-[20px] font-semibold text-teal-300">Try it</h3>
          <ol className="mt-3 space-y-3">
            {TO_TRY.map((step, index) => (
              <li key={step} className="flex gap-3 text-[17px] leading-snug text-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[13px] font-semibold">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-white/15 pt-5">
        <div className="flex items-center gap-3">
          <Logo size={32} />
          <a href={HOME_ROUTE} onClick={(event) => event.stopPropagation()} className="text-[18px] font-semibold underline-offset-4 hover:underline">
            {window.location.host}
          </a>
        </div>
        <a
          href={`https://${REPOSITORY}`}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
          className="text-[16px] text-slate-300 underline-offset-4 hover:underline"
        >
          Source: {REPOSITORY}
        </a>
      </div>
    </section>
  );
}
