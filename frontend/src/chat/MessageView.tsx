// One chat message: the user's bubble, or the assistant's answer with its notices and sources.
import { useState } from "react";
import type { ChatMessage, Citation, ViewerTarget } from "../types";
import { AnswerText } from "./AnswerText";
import { CaseBanner } from "./CaseBanner";
import { SourceList } from "./SourceList";
import { Trace } from "./Trace";
import { sectionLabel } from "./sectionLabel";

const STAGE_TEXT: Record<ChatMessage["stage"], string> = {
  triage: "Screening the message for safety and compliance routing…",
  retrieval: "Searching the approved labeling…",
  generation: "Writing a cited answer…",
  done: "",
};

function viewerTarget(message: ChatMessage, citation: Citation): ViewerTarget {
  const source = message.sources.find((candidate) => candidate.n === citation.n);
  return {
    docId: citation.doc_id,
    page: citation.page,
    quote: citation.cited_text,
    chunkId: citation.chunk_id,
    blockRects: citation.rects,
    title: source ? `${source.brand}${source.generic ? ` (${source.generic})` : ""}` : "Label",
    subtitle: source ? sectionLabel(source) : "",
  };
}

export function MessageView({
  message,
  streaming,
  onOpen,
  onOpenCase,
}: {
  message: ChatMessage;
  streaming: boolean;
  onOpen: (target: ViewerTarget) => void;
  onOpenCase: (id: string) => void;
}) {
  const [showTrace, setShowTrace] = useState(false);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[15px] leading-relaxed text-white">
          {message.text}
        </div>
      </div>
    );
  }

  const citations = message.segments.flatMap((segment) => segment.citations);
  const cited = message.sources.filter((source) => citations.some((citation) => citation.n === source.n));
  const openCitation = (citation: Citation) => onOpen(viewerTarget(message, citation));
  const waiting = streaming && message.stage !== "done" && !message.text && !message.error;

  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        {message.triage?.emergency && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            <strong className="font-semibold">This may be a medical emergency.</strong> Call 911 or go to the nearest
            emergency room now.
          </div>
        )}
        {message.cases.map((record) => (
          <CaseBanner key={record.id} record={record} onOpen={() => onOpenCase(record.id)} />
        ))}
        {waiting && (
          <div className="flex items-center gap-2.5 py-1.5 text-sm text-slate-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            {STAGE_TEXT[message.stage]}
          </div>
        )}
        <AnswerText
          segments={message.segments}
          sources={message.sources}
          streaming={streaming}
          onOpenCitation={openCitation}
        />
        {message.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message.error}</div>
        )}
        {!streaming && (
          <SourceList
            cited={cited}
            retrievedCount={message.sources.length}
            onOpen={(source) => {
              const first = citations.find((citation) => citation.n === source.n);
              if (first) openCitation(first);
            }}
          />
        )}
        {!streaming && message.done && message.triage && (
          <div>
            <button
              onClick={() => setShowTrace((shown) => !shown)}
              className="cursor-pointer text-xs text-slate-500 underline-offset-2 hover:text-accent hover:underline"
            >
              {showTrace ? "Hide" : "Show"} how this answer was produced
            </button>
            {showTrace && <Trace message={message} />}
          </div>
        )}
      </div>
    </div>
  );
}
