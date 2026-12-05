// Slide 6: the fixed sequence every question goes through.
import { Card, Flow, Slide } from "../parts";

const STEPS = [
  { name: "Screen", text: "The model fills in a fixed form: kind of message, products, any side effect described." },
  { name: "Route", text: "Plain code reads the form and opens the cases the message obliges." },
  { name: "Retrieve", text: "Search returns the 8 label passages most likely to hold the answer." },
  { name: "Answer", text: "The model writes from those passages only, and cites the exact text." },
  { name: "Record", text: "The whole turn is saved to the audit trail." },
];

export function PipelineSlide() {
  return (
    <Slide section="How it works" title="One question, five steps, always in this order">
      <Flow steps={STEPS} />
      <div className="mt-6 grid grid-cols-3 gap-5">
        <Card title="A workflow, not an agent">
          The order is fixed in code. The model never chooses whether to search or whether to open a case, so the
          behaviour is the same every time and can be tested.
        </Card>
        <Card title="Two model calls, with code between">
          Steps 1 and 4 call the model. Steps 2, 3 and 5 are ordinary Python. The compliance decision sits in the
          gap, where the model cannot skip it.
        </Card>
        <Card title="Streamed as it happens">
          Each step sends an event to the browser: <code>triage</code>, <code>case</code>, <code>sources</code>, then
          many <code>text</code> and <code>citation</code> events, then <code>done</code>.
        </Card>
      </div>
    </Slide>
  );
}
