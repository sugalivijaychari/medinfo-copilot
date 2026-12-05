// Slide 11: who may use the product, as a sequence of messages between the visitor, the
// API and the owner. The limits quoted are the constants in backend/app/access/service.py.
import { Canvas, Node, Tag, Wire, Wires } from "../diagram";
import { Slide } from "../Slide";

const VISITOR = 130;
const API = 576;
const OWNER = 1022;
const FIRST_MESSAGE = 96;
const MESSAGE_STEP = 48;
const LIFELINE_END = 424;
const MESSAGES: { from: number; to: number; says: string }[] = [
  { from: VISITOR, to: API, says: "name, email, company" },
  { from: API, to: VISITOR, says: "a 6-digit code by email: 10 minutes, 5 tries" },
  { from: VISITOR, to: API, says: "the code" },
  { from: API, to: OWNER, says: "an email with signed Approve and Decline links" },
  { from: OWNER, to: API, says: "Approve: a confirm page, then a POST" },
  { from: API, to: VISITOR, says: "a session cookie: 24 hours, 30 questions" },
  { from: VISITOR, to: API, says: "questions, each checked against the cookie" },
];

export function AccessSlide() {
  return (
    <Slide
      section="Access control"
      title="Questions cost money, so each visitor is approved by hand"
      legend={["outside", "code", "people"]}
      caption="The 30-question limit is one atomic SQL update, so two tabs cannot both take the last question."
    >
      <Canvas height={430}>
        <Wires>
          {[VISITOR, API, OWNER].map((lifeline) => (
            <Wire key={lifeline} points={[[lifeline, 52], [lifeline, LIFELINE_END]]} dashed head={false} />
          ))}
          {MESSAGES.map((message, index) => {
            const height = FIRST_MESSAGE + index * MESSAGE_STEP;
            return <Wire key={message.says} points={[[message.from, height], [message.to, height]]} />;
          })}
        </Wires>
        <Node at={[VISITOR - 100, 0]} size={[200, 52]} tone="outside" icon="person" title="Visitor" />
        <Node at={[API - 100, 0]} size={[200, 52]} tone="code" icon="server" title="API" />
        <Node at={[OWNER - 100, 0]} size={[200, 52]} tone="people" icon="person" title="Owner" />
        {MESSAGES.map((message, index) => (
          <Tag key={message.says} at={[(message.from + message.to) / 2, FIRST_MESSAGE + index * MESSAGE_STEP - 14]}>
            <b className="mr-1.5 text-ink">{index + 1}</b>
            {message.says}
          </Tag>
        ))}

        <Node at={[640, 84]} size={[330, 80]} align="left" icon="lock" title="Nothing secret is stored" sub="The code and the session token are kept only as keyed hashes." />
        <Node at={[176, 220]} size={[354, 80]} align="left" icon="mail" title="A scanner cannot approve" sub="Opening the link only shows a page. The button's POST decides." />
      </Canvas>
    </Slide>
  );
}
