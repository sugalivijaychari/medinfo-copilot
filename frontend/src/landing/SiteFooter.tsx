// The footer: what the product is, the page's sections, the public resources, and the disclaimer.
import { API_REFERENCE, API_SCHEMA } from "../api";
import { REPOSITORY } from "../links";
import { DECK_ROUTE } from "../route";
import { BUILT_WITH } from "../stack";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";
import { SectionLink } from "./SectionLink";
import { SECTIONS } from "./sections";

const LINK = "rounded-sm text-sm text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300";
const HEADING = "text-xs font-semibold uppercase tracking-[0.14em] text-slate-500";

const RESOURCES = [
  { name: "Presentation", href: DECK_ROUTE, outside: false },
  { name: "API reference", href: API_REFERENCE, outside: false },
  { name: "OpenAPI document", href: API_SCHEMA, outside: false },
  { name: "Source code", href: `https://${REPOSITORY}`, outside: true },
];

export function SiteFooter() {
  return (
    <footer className="bg-ink text-slate-400">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-6 py-14 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <Logo size={30} />
            <span className="text-[15px] font-semibold text-white">MedInfo Copilot</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            A medical-information assistant that answers only from FDA-approved labels and hands side effects and
            off-label questions to people.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Built with">
            {BUILT_WITH.map((item) => (
              <li key={item} className="rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="On this page">
          <h2 className={HEADING}>On this page</h2>
          <ul className="mt-4 space-y-2.5">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <SectionLink to={section.id} className={LINK}>
                  {section.name}
                </SectionLink>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Resources">
          <h2 className={HEADING}>Resources</h2>
          <ul className="mt-4 space-y-2.5">
            {RESOURCES.map((resource) => (
              <li key={resource.name}>
                <a
                  href={resource.href}
                  className={`${LINK} inline-flex items-center gap-1.5`}
                  {...(resource.outside ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {resource.name}
                  {resource.outside && <Icon name="external" size={13} />}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-6 py-6 text-xs leading-relaxed text-slate-500">
          A demonstration project. Not affiliated with or endorsed by any manufacturer, and not medical advice. Answers
          come only from public FDA labels. In an emergency, call 911.
        </p>
      </div>
    </footer>
  );
}
