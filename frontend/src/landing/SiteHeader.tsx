// The header: the product's name, the sections of the page, the two public resources, and the
// one action that matters. It stays at the top while the page scrolls.
import { API_REFERENCE } from "../api";
import { DECK_ROUTE } from "../route";
import { Logo } from "../ui/Logo";
import { BUTTON } from "./buttons";
import { RequestAccessButton } from "./RequestAccessButton";
import { SectionLink } from "./SectionLink";
import { SECTIONS } from "./sections";

const NAV_LINK =
  "rounded-md px-3 py-2 text-sm text-slate-300 transition hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
        <a href="/" className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-teal-300">
          <Logo size={32} />
          <span className="text-[15px] font-semibold text-white">MedInfo Copilot</span>
        </a>
        <nav aria-label="Sections of this page" className="hidden items-center lg:flex">
          {SECTIONS.filter((section) => section.inHeader).map((section) => (
            <SectionLink key={section.id} to={section.id} className={NAV_LINK}>
              {section.name}
            </SectionLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <a href={DECK_ROUTE} className={`${NAV_LINK} hidden sm:inline-flex`}>
            Presentation
          </a>
          <a href={API_REFERENCE} className={`${NAV_LINK} hidden sm:inline-flex`}>
            API reference
          </a>
          <RequestAccessButton className={`${BUTTON.primaryOnDark} ml-2 px-3.5 py-2`} />
        </div>
      </div>
    </header>
  );
}
