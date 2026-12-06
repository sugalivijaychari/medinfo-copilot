// The public page: what the product does and how, why it can be trusted, and the access card.
// It scrolls inside its own box, so the header sticks to the top of that box. The service's
// health is asked for once here and handed to every part that shows a live number.
import type { AccessState } from "../types";
import { ApiSection } from "./ApiSection";
import { ClosingCta } from "./ClosingCta";
import { Faq } from "./Faq";
import { Features } from "./Features";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { NoticeBar } from "./NoticeBar";
import { ProductPreview } from "./ProductPreview";
import { SafetySection } from "./SafetySection";
import { SectionLink } from "./SectionLink";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { useHealth } from "./useHealth";

const MAIN = "main-content";
const SKIP_LINK =
  "sr-only rounded-lg bg-white px-4 py-2 text-sm font-semibold text-ink shadow-lg focus:not-sr-only focus:fixed " +
  "focus:left-4 focus:top-4 focus:z-50 focus:outline-2 focus:outline-teal-300";

export function LandingPage({
  state,
  onState,
  onStartAgain,
}: {
  state: AccessState;
  onState: (state: AccessState) => void;
  onStartAgain: () => void;
}) {
  const { health, error } = useHealth();
  return (
    <div className="scroll-slim h-full overflow-auto bg-paper">
      <SectionLink to={MAIN} className={SKIP_LINK}>
        Skip to the content
      </SectionLink>
      <NoticeBar />
      <SiteHeader />
      <main id={MAIN} tabIndex={-1} className="outline-none">
        <Hero state={state} onState={onState} onStartAgain={onStartAgain} health={health} healthError={error} />
        <ProductPreview />
        <HowItWorks />
        <SafetySection />
        <Features />
        <ApiSection health={health} error={error} />
        <Faq health={health} />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
