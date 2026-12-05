// The answer as paragraphs and lists, with a numbered chip after each cited claim.
import { Fragment, type ReactNode } from "react";
import type { Citation, Segment, Source } from "../types";
import { compose, OPEN, toBlocks } from "./composeAnswer";
import { sectionLabel } from "./sectionLabel";

// Either **bold** or a citation marker; everything between them is plain text.
const BOLD_OR_MARKER = /(\*\*[^*]+\*\*|\u0001\d+\u0002)/g;
const QUOTE_CHARACTERS_IN_TOOLTIP = 220;
const CHIP =
  "mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px cursor-pointer items-center justify-center " +
  "rounded-md bg-accent-soft px-1 align-middle text-[11px] font-semibold text-accent ring-1 " +
  "ring-accent/25 transition hover:bg-accent hover:text-white";

export function AnswerText({
  segments,
  sources,
  streaming,
  onOpenCitation,
}: {
  segments: Segment[];
  sources: Source[];
  streaming: boolean;
  onOpenCitation: (citation: Citation) => void;
}) {
  const { text, chips } = compose(segments);
  const sourceByNumber = new Map(sources.map((source) => [source.n, source]));
  const blocks = toBlocks(text);
  if (blocks.length === 0) return null;

  const chip = (citation: Citation, key: number) => {
    const source = sourceByNumber.get(citation.n);
    const where = source ? `${source.brand} · ${sectionLabel(source)} · ` : "";
    const quote = citation.cited_text.slice(0, QUOTE_CHARACTERS_IN_TOOLTIP);
    return (
      <button
        key={key}
        onClick={() => onOpenCitation(citation)}
        title={`${where}page ${citation.page}\n“${quote}”`}
        className={CHIP}
      >
        {citation.n}
      </button>
    );
  };

  const inline = (value: string): ReactNode[] =>
    value.split(BOLD_OR_MARKER).map((part, key) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4)
        return <strong key={key} className="font-semibold">{part.slice(2, -2)}</strong>;
      if (part.startsWith(OPEN)) {
        const citation = chips[Number(part.slice(1, -1))];
        return citation ? chip(citation, key) : null;
      }
      return <Fragment key={key}>{part}</Fragment>;
    });

  return (
    <div className="space-y-2.5 text-[15px] leading-relaxed text-ink">
      {blocks.map((block, index) => {
        const isLast = streaming && index === blocks.length - 1;
        if (block.kind === "p")
          return <p key={index} className={isLast ? "caret" : ""}>{inline(block.lines.join(" "))}</p>;
        const List = block.kind === "ul" ? "ul" : "ol";
        const marker = block.kind === "ul" ? "list-disc" : "list-decimal";
        return (
          <List key={index} className={`space-y-1.5 pl-5 ${marker} marker:text-slate-400`}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className={isLast && itemIndex === block.items.length - 1 ? "caret" : ""}>
                {inline(item)}
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
