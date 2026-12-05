// Slide 11: who may use the product, and the details that make the gate hard to misuse.
import { Card, Flow, Slide } from "../parts";

const STEPS = [
  { name: "Ask", text: "Name, email and company on the home page." },
  { name: "Prove the email", text: "A six-digit code, valid ten minutes, five wrong tries." },
  { name: "Owner approves", text: "I get an email with Approve and Decline links." },
  { name: "Use", text: "24 hours and 30 questions. The waiting page opens by itself." },
];

export function AccessSlide() {
  return (
    <Slide
      section="Access control"
      title="Each question costs money, so people are let in by hand"
    >
      <Flow steps={STEPS} />
      <div className="mt-6 grid grid-cols-2 gap-5">
        <Card title="Nothing secret is stored">
          The code and the session token are kept only as keyed hashes (HMAC-SHA256). A copy of the database
          reveals neither.
        </Card>
        <Card title="Links that cannot be forged or pre-clicked">
          The approve link carries the request id and its signature. Opening it only shows a confirm page; the
          button's POST decides, so a mail scanner that follows links approves nobody.
        </Card>
        <Card title="Enforced on the server">
          Every route checks the session cookie (HttpOnly, SameSite=Lax). The 30-question limit is one atomic SQL
          update, so two tabs cannot both take the last question.
        </Card>
        <Card title="Visitors are kept apart">
          A visitor's id leads every conversation id, which is what keeps one visitor's chats, cases and audit
          entries out of another's view.
        </Card>
      </div>
    </Slide>
  );
}
