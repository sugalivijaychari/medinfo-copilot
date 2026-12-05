// Slide 9: the model classifies into a fixed schema, then code makes the compliance decision.
import { Code, Points, Slide, Takeaway } from "../parts";

const SCHEMA = `intent          label_question | off_label | out_of_scope | chitchat
products        list of product names
search_query    one self-contained query, pronouns resolved
adverse_event   detected, event_terms, patient_identifiable,
                reporter_identifiable, seriousness, onset, outcome
emergency       true | false
rationale       one sentence for a human reviewer`;

export function TriageSlide() {
  return (
    <Slide section="Steps 1 and 2 · Screening and routing" title="The model classifies. Code decides.">
      <div className="grid grid-cols-[1.15fr_1fr] gap-7">
        <div>
          <div className="mb-2 text-[14px] font-semibold uppercase tracking-wider text-slate-500">
            What the model must return (structured output, validated against a schema)
          </div>
          <Code size={14}>{SCHEMA}</Code>
          <p className="mt-3 text-[16px] leading-snug text-slate-600">
            The prompt includes each loaded product's approved uses (section 1 of its label), which is how an
            off-label question is recognised.
          </p>
        </div>
        <div>
          <div className="mb-2 text-[14px] font-semibold uppercase tracking-wider text-slate-500">
            What ordinary code then does with it
          </div>
          <Points
            size={18}
            items={[
              <><b>Side effect detected</b> → open an adverse event case and check the four minimum criteria: a patient, a reporter, a product, an event.</>,
              <><b>Off-label</b> → open a Medical Information request. Retrieval is limited to section 1, so the answer can only say what the product <i>is</i> approved for.</>,
              <><b>Product defect</b> → open a quality complaint.</>,
              <>Each case waits in a queue for a person. Nothing is sent anywhere automatically.</>,
            ]}
          />
        </div>
      </div>
      <div className="mt-5">
        <Takeaway>
          A rule that opens a case can be unit-tested and audited. A model that usually opens one cannot.
        </Takeaway>
      </div>
    </Slide>
  );
}
