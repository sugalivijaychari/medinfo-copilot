// Section: the questions a visitor is likely to ask first, each answer checked against the code.
import { ACCESS_HOURS, QUESTIONS_PER_ACCESS } from "../access/limits";
import { QUALITY } from "../deck/facts";
import type { Health } from "../types";
import { Icon } from "../ui/Icon";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

function questions(health: Health | null) {
  const howMany = health ? ` (${health.documents} at the moment)` : "";
  return [
    {
      asked: "Where do the answers come from?",
      answer: `Only from the FDA-approved labels in its library${howMany}. Search finds the passages that match the question, the answer is written from those alone, and each claim carries the label text it rests on. When the labels do not say, the answer says so and offers to pass the question to Medical Information.`,
    },
    {
      asked: "Is this medical advice?",
      answer: "No. It is a demonstration that reports what the labeling says. It does not tell anyone to start, stop or change a medicine; those decisions belong with their prescriber.",
    },
    {
      asked: "What happens when someone describes a side effect?",
      answer: "Code opens an adverse event case in the review queue and checks it against the four minimum criteria for a valid case. The reply acknowledges what happened, gives the case number and suggests speaking to a doctor or pharmacist. If it sounds like an emergency, the reply begins with emergency advice.",
    },
    {
      asked: "What about questions on unapproved uses?",
      answer: "The answer does not discuss that use. It says the use is not in the approved labeling, states what the product is approved for, and gives the number of the Medical Information request opened for a specialist to follow up.",
    },
    {
      asked: "Can the model skip the safety steps?",
      answer: "No. The model's first call only fills in a form about the message. Ordinary code reads that form and opens the cases before the answer is written, so a side effect the form records always becomes a case. How well the form is filled in is measured with test messages that must be routed correctly.",
    },
    {
      asked: "Why does access need approval?",
      answer: `Every question is answered by a paid model, so each visitor is approved by hand. Access lasts ${ACCESS_HOURS} hours and ${QUESTIONS_PER_ACCESS} questions, and each visitor sees only their own conversations and cases.`,
    },
    {
      asked: "How is the quality checked?",
      answer: `Each pull request runs ${QUALITY.checksOnAPullRequest} checks: ${QUALITY.tests} backend tests that need no network, a type-checked build of the interface, a build of the API image, and the Terraform files. A set of ${QUALITY.goldenQuestions} golden questions, written from the labels' own text, checks that the right label sections are found and that side effects and off-label questions are routed to people.`,
    },
  ];
}

export function Faq({ health }: { health: Health | null }) {
  return (
    <Section id="faq" surface="paper">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <SectionHeading
          id="faq-title"
          kicker="Questions"
          title="Frequently asked"
          text="What the product does with a question, and what it will not do."
        />
        <div className="divide-y divide-line rounded-2xl border border-line bg-white px-6">
          {questions(health).map((entry) => (
            <details key={entry.asked} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 text-left font-medium text-ink focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                {entry.asked}
                <span className="shrink-0 text-slate-400 transition group-open:rotate-45 group-open:text-accent">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p className="pb-5 pr-8 text-[15px] leading-relaxed text-slate-600">{entry.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
