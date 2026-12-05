// Slide 2: the three rules that make this harder than an ordinary document chatbot.
import { Card, Slide, Takeaway } from "../parts";

export function ProblemSlide() {
  return (
    <Slide
      section="The problem"
      title="A drug company's question line is tightly regulated"
      lead="Doctors and patients ask about doses, side effects and interactions every day. Three rules govern every answer the company gives."
    >
      <div className="grid grid-cols-3 gap-5">
        <Card title="1 · Say only what the label says" accent>
          Every statement must be consistent with the FDA-approved label for that drug, and traceable to it. A
          plausible answer that is not in the label is a violation.
        </Card>
        <Card title="2 · Unapproved uses go to specialists" accent>
          A question about a use the FDA has not approved, called <b>off-label</b>, may only be handled by the
          Medical Information team, not by an automated channel.
        </Card>
        <Card title="3 · Side effects must be captured" accent>
          If anyone mentions a reaction a real person had, an <b>adverse event</b>, the company must record it and
          pass it to Drug Safety, even when it was said in passing.
        </Card>
      </div>
      <div className="mt-6">
        <Takeaway>
          A general chatbot breaks all three: it can state facts that are not in the label, discuss any use, and let
          a side-effect report scroll past. The engineering problem is to make each rule hold by construction.
        </Takeaway>
      </div>
    </Slide>
  );
}
