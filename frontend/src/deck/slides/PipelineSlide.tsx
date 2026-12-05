// Slide 6: the fixed sequence every question goes through, drawn in two lanes so it is
// plain which steps the model does and which are ordinary code.
import { Canvas, Node, Tag, Wire, Wires, Zone, type Tone } from "../diagram";
import { Slide } from "../Slide";

const STEP_WIDTH = 170;
const MODEL_LANE_TOP = 40; // where a step box sits when the model does it
const CODE_LANE_TOP = 216; // and when our code does it
const STEPS: { name: string; does: string; tone: Tone; left: number; event: string }[] = [
  { name: "Screen", does: "fill in a fixed form about the message", tone: "model", left: 190, event: "triage" },
  { name: "Route", does: "open the cases the form obliges", tone: "code", left: 384, event: "case" },
  { name: "Retrieve", does: "find the 8 best label passages", tone: "code", left: 578, event: "sources" },
  { name: "Answer", does: "write only from those, and cite", tone: "model", left: 772, event: "text · citation" },
  { name: "Record", does: "save the whole turn", tone: "code", left: 966, event: "done" },
];

export function PipelineSlide() {
  return (
    <Slide
      section="How it works"
      title="Five fixed steps: the model works twice, code does the rest"
      legend={["model", "code"]}
      caption="The compliance decision is step 2: ordinary code between the two model calls, where the model cannot skip it."
    >
      <Canvas height={436}>
        <Zone at={[0, 0]} size={[1152, 160]} tone="model" label="Language model" />
        <Zone at={[0, 176]} size={[1152, 160]} tone="code" label="Our code · Python" />
        <Wires>
          <Wire points={[[112, 90], [190, 90]]} />
          <Wire points={[[275, 140], [275, 266], [384, 266]]} />
          <Wire points={[[554, 266], [578, 266]]} />
          <Wire points={[[663, 216], [663, 90], [772, 90]]} />
          <Wire points={[[857, 140], [857, 266], [966, 266]]} />
          {STEPS.slice(1).map((step) => (
            <Wire key={step.name} points={[[step.left - 24, 406], [step.left, 406]]} />
          ))}
        </Wires>
        <Tag at={[66, 90]} plain>
          a question
        </Tag>
        {STEPS.map((step, index) => (
          <div key={step.name}>
            <Node
              at={[step.left, step.tone === "model" ? MODEL_LANE_TOP : CODE_LANE_TOP]}
              size={[STEP_WIDTH, 100]}
              tone={step.tone}
              kicker={`Step ${index + 1}`}
              title={step.name}
              sub={step.does}
            />
            <Node at={[step.left, 386]} size={[STEP_WIDTH, 40]}>
              <code className="text-[15px] text-ink">{step.event}</code>
            </Node>
          </div>
        ))}
        <div className="absolute w-[170px] text-[14px] leading-snug text-slate-600" style={{ left: 0, top: 386 }}>
          Events the browser receives as each step happens
        </div>
      </Canvas>
    </Slide>
  );
}
