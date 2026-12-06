// The last call to action: what to try first, and the two ways in.
import { DECK_ROUTE } from "../route";
import { Icon } from "../ui/Icon";
import { Backdrop } from "./Backdrop";
import { BUTTON } from "./buttons";
import { RequestAccessButton } from "./RequestAccessButton";

export function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="mx-auto max-w-6xl px-6 pb-20 sm:pb-24">
      <div className="relative isolate overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center text-white sm:px-12 sm:py-16">
        <Backdrop />
        <h2 id="closing-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Try it on a real label
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
          Request access, ask a dosing question and click a chip. Then describe a side effect and open the Review queue.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <RequestAccessButton className={BUTTON.primaryOnDark}>
            Request access <Icon name="arrow" size={15} />
          </RequestAccessButton>
          <a href={DECK_ROUTE} className={BUTTON.secondaryOnDark}>
            <Icon name="slides" size={16} /> See the presentation
          </a>
        </div>
      </div>
    </section>
  );
}
