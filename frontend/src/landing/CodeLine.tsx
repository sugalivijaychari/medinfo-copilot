// One line of a code sample, coloured by a few plain rules: comments, request lines, headers,
// event names and JSON. It is for showing short samples, not a general highlighter.
import type { ReactNode } from "react";

const JSON_PART = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g;
const REQUEST_LINE = /^(GET|POST|PATCH|DELETE) (.*)$/;
const NAMED_LINE = /^(event|data|Cookie|Content-Type): (.*)$/;

function Json({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let from = 0;
  for (const match of text.matchAll(JSON_PART)) {
    const [whole, string, colon] = match;
    const at = match.index ?? 0;
    if (at > from) parts.push(<span key={`plain${from}`}>{text.slice(from, at)}</span>);
    // A string before a colon is a key; any other string is a value; the rest are numbers and literals.
    const tone = string ? (colon ? "text-sky-300" : "text-amber-200") : "text-violet-300";
    parts.push(
      <span key={`part${at}`} className={tone}>
        {string ?? whole}
      </span>,
    );
    if (colon) parts.push(<span key={`colon${at}`}>{colon}</span>);
    from = at + whole.length;
  }
  if (from < text.length) parts.push(<span key={`plain${from}`}>{text.slice(from)}</span>);
  return <>{parts}</>;
}

function Coloured({ text }: { text: string }) {
  if (text.startsWith("//")) return <span className="text-slate-500">{text}</span>;
  const request = REQUEST_LINE.exec(text);
  if (request) {
    return (
      <>
        <span className="font-semibold text-teal-300">{request[1]}</span> <span className="text-white">{request[2]}</span>
      </>
    );
  }
  const named = NAMED_LINE.exec(text);
  if (named) {
    return (
      <>
        <span className="text-slate-500">{named[1]}:</span>{" "}
        {named[1] === "event" ? <span className="text-teal-200">{named[2]}</span> : <Json text={named[2]} />}
      </>
    );
  }
  return <Json text={text} />;
}

// A line too long for the window wraps, and the rest of it is indented under its start.
export function CodeLine({ text }: { text: string }) {
  return <span className="block pl-[4ch] indent-[-4ch]">{text ? <Coloured text={text} /> : " "}</span>;
}
