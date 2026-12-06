// The samples the developer section shows. The chat sample uses the request fields and event
// names of backend/app/api/schemas/chat.py, shortened with "…"; its drug facts come from EXAMPLE.
// The health sample is the running service's own reply, so nothing in it is written here.
import type { Health } from "../types";
import { EXAMPLE } from "./example";

const ANSWER_OPENING = EXAMPLE.reduced.split(" in patients")[0];
const QUOTE_OPENING = EXAMPLE.quote.split(" in patients")[0];

export const CHAT_SAMPLE = [
  "// Ask a question: needs open access, carried by the session cookie",
  "POST /api/chat",
  "Cookie: medinfo_session=…",
  "Content-Type: application/json",
  "",
  ...JSON.stringify({ message: EXAMPLE.question, audience: "hcp" }, null, 2).split("\n"),
  "",
  "// The answer streams back as server-sent events, one step at a time",
  "event: triage",
  `data: {"intent": "label_question", "products": ["${EXAMPLE.brand}"], "emergency": false, …}`,
  "",
  "event: sources",
  `data: {"sources": [{"n": 1, "brand": "${EXAMPLE.brand}", "section_no": "${EXAMPLE.sectionNumber}", "page": ${EXAMPLE.page}, …}], …}`,
  "",
  "event: text",
  `data: {"index": 1, "text": "${ANSWER_OPENING} …"}`,
  "",
  "event: citation",
  `data: {"index": 1, "n": 1, "page": ${EXAMPLE.page}, "cited_text": "${QUOTE_OPENING} …", …}`,
  "",
  "event: done",
  `data: {"stop_reason": "end_turn", "cited_sources": [1], …}`,
];

export function healthSample(health: Health | null, error: string) {
  const opening = ["// Open to anyone: what the running service has loaded, never any content", "GET /api/health", ""];
  if (error) return [...opening, `// The service did not answer: ${error}`];
  if (!health) return [...opening, "// Asking the service…"];
  return [...opening, ...JSON.stringify(health, null, 2).split("\n")];
}
