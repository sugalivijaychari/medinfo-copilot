// Section: the rules a drug company must keep, and why each one holds by construction here.
import { Icon, type IconName } from "../ui/Icon";
import { Backdrop } from "./Backdrop";
import { RoutingDiagram } from "./RoutingDiagram";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

const GUARANTEES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "inbox",
    title: "Every case waits for a person",
    text: "Nothing is sent anywhere automatically. A reviewer starts, submits or closes each case.",
  },
  {
    icon: "shield",
    title: "Unapproved uses are not discussed",
    text: "The answer states only what the product is approved for, and the question goes to Medical Information.",
  },
  {
    icon: "list",
    title: "Every turn is on the record",
    text: "The question, the routing decision, the passages found, the answer and the text each claim cites.",
  },
];

export function SafetySection() {
  return (
    <Section id="safety" surface="dark">
      <Backdrop />
      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <div>
          <SectionHeading
            id="safety-title"
            kicker="Safety by design"
            title="The model classifies. Code decides."
            text="A drug company must not discuss unapproved uses, and must capture every side effect it hears about. Here those decisions are made by plain code, which can be tested and audited."
            dark
          />
          <ul className="mt-10 space-y-6">
            {GUARANTEES.map((guarantee) => (
              <li key={guarantee.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300 ring-1 ring-teal-400/20">
                  <Icon name={guarantee.icon} />
                </span>
                <div>
                  <h3 className="font-semibold text-white">{guarantee.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">{guarantee.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <RoutingDiagram />
      </div>
    </Section>
  );
}
