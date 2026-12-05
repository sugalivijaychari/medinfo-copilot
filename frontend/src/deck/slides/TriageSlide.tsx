// Slide 8: the model fills in a fixed form, then ordinary code makes the compliance
// decision. The field names are those of Triage in backend/app/assistant/triage.py, and
// the three rules are those of open_cases in backend/app/routing.py.
import { Canvas, Node, Wire, Wires, Zone } from "../diagram";
import { Slide } from "../Slide";

const FORM = { left: 430, top: 20, width: 330, headingHeight: 48 };
const FIELDS: { name: string; holds: string; height: number }[] = [
  { name: "intent", holds: "label_question · off_label · out_of_scope · chitchat", height: 62 },
  { name: "products", holds: "the products named", height: 42 },
  { name: "search_query", holds: "one clear query", height: 42 },
  { name: "adverse_event", holds: "detected, terms, seriousness …", height: 42 },
  { name: "product_quality_complaint", holds: "true or false", height: 42 },
  { name: "emergency", holds: "true or false", height: 42 },
  { name: "rationale", holds: "one sentence for a reviewer", height: 42 },
];
// Where each field's row starts: under the heading, after the rows before it.
const FIELD_TOPS = FIELDS.map(
  (_, index) => FORM.top + FORM.headingHeight + FIELDS.slice(0, index).reduce((sum, field) => sum + field.height, 0),
);
const RULES = [
  { when: "if off-label", opens: "Medical Information request", middle: 99 },
  { when: "if a side effect is described", opens: "Adverse event case", middle: 235 },
  { when: "if a product defect is reported", opens: "Quality complaint", middle: 345 },
];

export function TriageSlide() {
  return (
    <Slide
      section="Steps 1 and 2 · Screen and route"
      title="The model classifies the message. Code makes the decision."
      legend={["model", "code", "people", "store"]}
      caption="A rule that opens a case can be unit-tested and audited. A model that usually opens one cannot."
    >
      <Canvas height={424}>
        <Zone at={[796, 0]} size={[356, 424]} tone="code" label="Plain Python decides · routing.py" />
        <Wires>
          <Wire points={[[160, 195], [200, 195]]} />
          <Wire points={[[390, 195], [430, 195]]} />
          <Wire points={[[295, 304], [295, 250]]} />
          <Wire points={[[760, 99], [814, 99]]} />
          <Wire points={[[760, 235], [814, 235]]} />
          <Wire points={[[760, 277], [778, 277], [778, 345], [814, 345]]} />
          {RULES.map((rule) => (
            <Wire key={rule.when} points={[[964, rule.middle], [994, rule.middle]]} />
          ))}
        </Wires>
        <Node at={[0, 150]} size={[160, 90]} tone="outside" icon="person" title="Message" />
        <Node at={[200, 140]} size={[190, 110]} tone="model" icon="model" title="Language model" sub="fills in the form, nothing more" />
        <Node at={[200, 304]} size={[190, 100]} tone="store" title="Approved uses" sub="section 1 of every loaded label, in the prompt" />

        <div className="absolute rounded-xl border-2 border-slate-500 bg-white" style={{ left: FORM.left, top: FORM.top, width: FORM.width, height: 390 }}>
          <div className="flex items-center px-4 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-slate-500" style={{ height: FORM.headingHeight }}>
            The form it must return, checked against a schema
          </div>
        </div>
        {FIELDS.map((field, index) => (
          <div
            key={field.name}
            className="absolute flex flex-col justify-center border-t border-line px-4"
            style={{ left: FORM.left + 2, top: FIELD_TOPS[index], width: FORM.width - 4, height: field.height }}
          >
            <code className="text-[14px] font-semibold leading-tight text-ink">{field.name}</code>
            <div className="text-[13px] leading-tight text-slate-500">{field.holds}</div>
          </div>
        ))}

        {RULES.map((rule) => (
          <div key={rule.when}>
            <Node at={[814, rule.middle - 30]} size={[150, 60]} tone="code">
              <div className="text-[15px] font-semibold leading-tight text-ink">{rule.when}</div>
            </Node>
            <Node at={[994, rule.middle - 36]} size={[146, 72]} tone="people">
              <div className="text-[15px] font-semibold leading-tight text-ink">{rule.opens}</div>
            </Node>
          </div>
        ))}
        <div className="absolute text-center text-[14.5px] text-slate-600" style={{ left: 796, top: 392, width: 356 }}>
          Each case waits in a queue for a person.
        </div>
      </Canvas>
    </Slide>
  );
}
