// Slide 2: the three rules that make this harder than an ordinary document chatbot.
// Each column reads downwards: what someone asks, the rule it falls under, what must happen.
import { Canvas, Node, Wire, Wires, type Tone } from "../diagram";
import { Slide } from "../Slide";

const COLUMN_WIDTH = 352;
const COLUMN_STEP = 400;
const RULES: { asks: string; rule: string; means: string; must: string; how: string; tone: Tone }[] = [
  {
    asks: "“What is the dose of Eliquis for atrial fibrillation?”",
    rule: "Say only what the label says",
    means: "every statement traceable to the approved label",
    must: "Answer from the label",
    how: "and cite the passage for each claim",
    tone: "code",
  },
  {
    asks: "“Can Eliquis be used to prevent migraines?”",
    rule: "Unapproved uses go to specialists",
    means: "an off-label question is not for a chatbot",
    must: "Hand it to Medical Information",
    how: "without discussing that use",
    tone: "people",
  },
  {
    asks: "“My father has had nosebleeds every day since he started Eliquis.”",
    rule: "Every side effect is captured",
    means: "an adverse event, even when said in passing",
    must: "Open a case for Drug Safety",
    how: "with what is needed to report it",
    tone: "people",
  },
];

export function ProblemSlide() {
  return (
    <Slide
      section="The problem"
      title="Three rules govern every answer a drug company gives"
      legend={["code", "people", "outside"]}
      caption="A general chatbot breaks all three: it can invent facts, discuss any use, and let a side effect scroll past."
    >
      <Canvas height={400}>
        <Wires>
          {RULES.map((rule, column) => {
            const middle = column * COLUMN_STEP + COLUMN_WIDTH / 2;
            return (
              <g key={rule.rule}>
                <Wire points={[[middle, 104], [middle, 138]]} />
                <Wire points={[[middle, 262], [middle, 296]]} />
              </g>
            );
          })}
        </Wires>
        {RULES.map((rule, column) => {
          const left = column * COLUMN_STEP;
          return (
            <div key={rule.rule}>
              <Node at={[left, 0]} size={[COLUMN_WIDTH, 104]} tone="outside" kicker="Someone asks">
                <div className="text-[17px] leading-snug text-slate-700">{rule.asks}</div>
              </Node>
              <Node at={[left, 138]} size={[COLUMN_WIDTH, 124]} kicker={`Rule ${column + 1}`} title={rule.rule} sub={rule.means} />
              <Node at={[left, 296]} size={[COLUMN_WIDTH, 104]} tone={rule.tone} kicker="So the system must" title={rule.must} sub={rule.how} />
            </div>
          );
        })}
      </Canvas>
    </Slide>
  );
}
