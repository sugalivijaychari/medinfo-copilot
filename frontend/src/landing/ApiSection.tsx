// Section: the documented API behind every screen, for anyone who wants to check it or build on it.
import { API_REFERENCE, API_SCHEMA } from "../api";
import type { Health } from "../types";
import { Icon, type IconName } from "../ui/Icon";
import { BUTTON } from "./buttons";
import { CodeWindow } from "./CodeWindow";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

const POINTS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "document",
    title: "Every route described",
    text: "An interactive reference, generated from the code, lists what each route takes, what it returns and each error it can give.",
  },
  {
    icon: "chat",
    title: "Answers as a stream",
    text: "A chat turn arrives as server-sent events, one for each step, so a client can show the answer as it is written.",
  },
  {
    icon: "lock",
    title: "Access checked on the server",
    text: "Apart from asking for access, the health check and the reference itself, every route needs approved access.",
  },
];

export function ApiSection({ health, error }: { health: Health | null; error: string }) {
  return (
    <Section id="api" surface="white">
      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
        <div>
          <SectionHeading
            id="api-title"
            kicker="For developers"
            title="A documented API behind every screen"
            text="The interface uses nothing the API does not offer, so everything a visitor can do, a script can do too."
          />
          <ul className="mt-8 space-y-5">
            {POINTS.map((point) => (
              <li key={point.title} className="flex gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Icon name={point.icon} size={18} />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-ink">{point.title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={API_REFERENCE} className={BUTTON.primary}>
              Open the API reference <Icon name="arrow" size={15} />
            </a>
            <a href={API_SCHEMA} className={BUTTON.secondary}>
              <Icon name="code" size={15} /> OpenAPI document
            </a>
          </div>
        </div>
        <CodeWindow health={health} error={error} />
      </div>
    </Section>
  );
}
