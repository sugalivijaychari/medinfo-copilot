// Slide 4: what the product does in each of the four situations.
import { Slide, Takeaway } from "../parts";

const BEHAVIOURS = [
  ["A question the label answers", "A grounded answer. Each claim ends in a numbered chip that opens the PDF on the right page with the passage highlighted."],
  ["A question about an unapproved use", "No discussion of that use. It states what the product is approved for and opens a Medical Information request."],
  ["A described side effect", "An adverse event case is opened with the four minimum reporting criteria, seriousness and a check against the label, queued for a person."],
  ["A possible emergency", "The first thing it says is to seek emergency care."],
];

export function SolutionSlide() {
  return (
    <Slide
      section="The product"
      title="One assistant, four behaviours"
      lead="It answers only from the labels that have been uploaded, and hands everything else to people."
    >
      <div className="space-y-2.5">
        {BEHAVIOURS.map(([situation, behaviour]) => (
          <div key={situation} className="grid grid-cols-[330px_1fr] items-center gap-5 rounded-2xl border border-line bg-white px-5 py-3">
            <div className="text-[20px] font-semibold leading-snug text-ink">{situation}</div>
            <div className="text-[18px] leading-snug text-slate-600">{behaviour}</div>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <Takeaway>
          Every turn is written to an audit trail: the question, the routing decision, the passages retrieved, the
          answer and the exact text each claim cites.
        </Takeaway>
      </div>
    </Slide>
  );
}
