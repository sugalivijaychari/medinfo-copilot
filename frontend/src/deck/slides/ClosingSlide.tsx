// Slide 15: how to try it, and what the demo does not do.
import { API_REFERENCE } from "../../api";
import { HOME_ROUTE } from "../../route";
import { QUALITY } from "../facts";
import { REPOSITORY } from "../../links";
import { Logo } from "../../ui/Logo";

const TO_TRY = [
  ["Request access", "on the home page; approval is by hand"],
  ["Ask a dosing question", "then click a numbered chip"],
  ["Ask about an unapproved use", "and see what it declines to discuss"],
  ["Describe a side effect", "then open the Review queue"],
];

const LIMITS = [
  ["Tables", "are read as running text, so an answer that depends on one table cell is the weakest kind."],
  ["Evaluation", `is ${QUALITY.goldenQuestions} questions. Real use needs hundreds, reviewed by clinicians.`],
  ["Availability", "spans several zones on Lambda and Aurora DSQL, but no backup schedule is set up yet."],
  ["Drug Safety", "submission is simulated. Real use needs a safety database, sign-on and formal validation."],
];

const HEADING = "text-[14px] font-semibold uppercase tracking-[0.16em] text-teal-300";

export function ClosingSlide() {
  return (
    <section className="flex h-full w-full flex-col bg-ink px-16 pb-9 pt-10 text-white">
      <div className={HEADING}>Limits and next steps</div>
      <h2 className="mt-1.5 text-[38px] font-semibold leading-[1.15] tracking-tight">How to try it, and what it does not do yet</h2>

      <div className="mt-10">
        <div className={HEADING}>Try it in four steps</div>
        <div className="relative mt-5 grid grid-cols-4 gap-6">
          <div className="absolute left-6 right-[25%] top-6 h-0.5 bg-white/20" />
          {TO_TRY.map(([step, detail], index) => (
            <div key={step} className="relative">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-300 text-[21px] font-bold text-ink">{index + 1}</div>
              <div className="mt-4 text-[23px] font-semibold leading-snug">{step}</div>
              <div className="mt-1.5 text-[18px] leading-snug text-slate-300">{detail}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-12 flex-1">
        <div className={HEADING}>Honest limits</div>
        <div className="mt-5 grid grid-cols-4 gap-6">
          {LIMITS.map(([subject, limit]) => (
            <div key={subject} className="rounded-xl border border-white/15 bg-white/[0.05] px-5 py-4 text-[17.5px] leading-snug text-slate-300">
              <b className="text-white">{subject}</b> {limit}
            </div>
          ))}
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
          href={API_REFERENCE}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
          className="text-[16px] text-slate-300 underline-offset-4 hover:underline"
        >
          API reference: {window.location.host}
          {API_REFERENCE}
        </a>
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
