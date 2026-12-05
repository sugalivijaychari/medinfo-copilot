// Slide 4: what the product does with each of the four kinds of message.
import { Canvas, Node, Wire, Wires, type Tone } from "../diagram";
import { Slide } from "../Slide";

const ROW_HEIGHT = 84;
const ROW_STEP = 100;
const MESSAGE_MIDDLE = 195; // the height at which the arrows leave the message box
const BEHAVIOURS: { when: string; kind: string; does: string; detail: string; tone: Tone }[] = [
  {
    when: "The label answers it",
    kind: "an on-label question",
    does: "Answers with numbered citations",
    detail: "each one opens the PDF page with the passage highlighted",
    tone: "code",
  },
  {
    when: "It asks about an unapproved use",
    kind: "an off-label question",
    does: "Opens a Medical Information request",
    detail: "and says only what the product is approved for",
    tone: "people",
  },
  {
    when: "It describes a side effect",
    kind: "an adverse event",
    does: "Opens an adverse event case for Drug Safety",
    detail: "with the four minimum reporting criteria checked",
    tone: "people",
  },
  {
    when: "It sounds like an emergency",
    kind: "someone may be in danger now",
    does: "Says first: seek emergency care",
    detail: "then shares what the label says",
    tone: "code",
  },
];

export function SolutionSlide() {
  return (
    <Slide section="The product" title="Four kinds of message, four fixed behaviours" legend={["code", "people", "store", "outside"]}>
      <Canvas height={452}>
        <Wires>
          {BEHAVIOURS.map((behaviour, row) => {
            const middle = row * ROW_STEP + ROW_HEIGHT / 2;
            return (
              <g key={behaviour.when}>
                <Wire points={[[170, MESSAGE_MIDDLE], [205, MESSAGE_MIDDLE], [205, middle], [240, middle]]} />
                <Wire points={[[540, middle], [600, middle]]} />
              </g>
            );
          })}
        </Wires>
        <Node at={[0, 150]} size={[170, 90]} tone="outside" icon="person" title="A message" sub="from a doctor or a patient" />
        {BEHAVIOURS.map((behaviour, row) => (
          <div key={behaviour.when}>
            <Node at={[240, row * ROW_STEP]} size={[300, ROW_HEIGHT]} title={behaviour.when} sub={behaviour.kind} />
            <Node at={[600, row * ROW_STEP]} size={[552, ROW_HEIGHT]} tone={behaviour.tone} title={behaviour.does} sub={behaviour.detail} />
          </div>
        ))}
        <Node at={[0, 404]} size={[1152, 48]} tone="store">
          <div className="text-[16px] text-slate-700">
            <b className="text-ink">Every turn is saved to the audit trail:</b> the question, the routing decision, the passages
            found, the answer and the text each claim cites.
          </div>
        </Node>
      </Canvas>
    </Slide>
  );
}
