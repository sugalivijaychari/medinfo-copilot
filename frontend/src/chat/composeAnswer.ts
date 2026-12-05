// Turning the streamed text blocks into paragraphs and lists with citation markers.
import type { Citation, Segment } from "../types";

export const OPEN = "\u0001";
export const CLOSE = "\u0002";

/** Join the streamed text blocks, dropping a citation marker after each cited claim. */
export function compose(segments: Segment[]): { text: string; chips: Citation[] } {
  const chips: Citation[] = [];
  let text = "";
  for (const seg of segments) {
    const body = seg.text.replace(/\s+$/, "");
    if (!seg.citations.length || !body) {
      text += seg.text;
      continue;
    }
    const seen = new Set<string>();
    let marks = "";
    for (const c of seg.citations) {
      const key = `${c.n}:${c.page}`;
      if (seen.has(key)) continue;
      seen.add(key);
      chips.push(c);
      marks += `${OPEN}${chips.length - 1}${CLOSE}`;
    }
    text += body + marks + seg.text.slice(body.length);
  }
  return { text, chips };
}

export type Block = { kind: "p"; lines: string[] } | { kind: "ul" | "ol"; items: string[] };

export function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd().replace(/^#{1,4}\s+/, "");
    const last = blocks[blocks.length - 1];
    if (!line.trim()) {
      blocks.push({ kind: "p", lines: [] });
      continue;
    }
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet) {
      if (last?.kind === "ul") last.items.push(bullet[1]);
      else blocks.push({ kind: "ul", items: [bullet[1]] });
    } else if (numbered) {
      if (last?.kind === "ol") last.items.push(numbered[1]);
      else blocks.push({ kind: "ol", items: [numbered[1]] });
    } else if (last?.kind === "p") {
      last.lines.push(line);
    } else if (last && /^\s{2,}/.test(raw)) {
      last.items[last.items.length - 1] += ` ${line.trim()}`;
    } else {
      blocks.push({ kind: "p", lines: [line] });
    }
  }
  return blocks.filter((b) => b.kind !== "p" || b.lines.length > 0);
}
