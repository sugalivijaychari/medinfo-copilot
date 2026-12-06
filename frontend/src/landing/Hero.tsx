// The first screen: what the product is, why it can be trusted, and the access card beside it.
import { AccessCard } from "../access/AccessCard";
import { API_REFERENCE } from "../api";
import { DECK_ROUTE } from "../route";
import type { AccessState, Health } from "../types";
import { Icon } from "../ui/Icon";
import { Backdrop } from "./Backdrop";
import { BUTTON } from "./buttons";
import { ProofBar } from "./ProofBar";
import { ACCESS_CARD, FIRST_FIELD } from "./sections";

const PROMISES = [
  "Answers drawn only from the approved label",
  "A numbered citation on every claim, opening its page",
  "Side effects and off-label questions sent to people by code",
];

export function Hero({
  state,
  onState,
  onStartAgain,
  health,
  healthError,
}: {
  state: AccessState;
  onState: (state: AccessState) => void;
  onStartAgain: () => void;
  health: Health | null;
  healthError: string;
}) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-ink text-white">
      <Backdrop />
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 pb-16 pt-14 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-16 lg:pb-20 lg:pt-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
            Medical information assistant
          </p>
          <h1 id="hero-title" className="mt-6 text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            Drug label answers you can <span className="text-teal-300">trace to the page.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
            Ask about dosing, warnings or interactions. MedInfo Copilot answers only from FDA-approved labeling, cites the
            exact passage behind every claim, and hands side-effect reports and off-label questions to people.
          </p>
          <ul className="mt-7 space-y-2.5">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-center gap-3 text-[15px] text-slate-200">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-400/15 text-teal-300">
                  <Icon name="check" size={13} />
                </span>
                {promise}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href={DECK_ROUTE} className={BUTTON.secondaryOnDark}>
              <Icon name="slides" size={16} /> See the presentation
            </a>
            <a href={API_REFERENCE} className={BUTTON.quietOnDark}>
              <Icon name="code" size={16} /> API reference <Icon name="arrow" size={14} />
            </a>
          </div>
        </div>
        <div id={ACCESS_CARD} tabIndex={-1} className="scroll-mt-24 outline-none">
          <AccessCard state={state} onState={onState} onStartAgain={onStartAgain} firstFieldId={FIRST_FIELD} />
        </div>
      </div>
      <ProofBar health={health} error={healthError} />
    </section>
  );
}
