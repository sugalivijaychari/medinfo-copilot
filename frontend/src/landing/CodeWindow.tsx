// A dark code window with two tabs: the live health reply, and a chat turn on the wire.
// The tabs follow the usual pattern: arrow keys move between them, only the chosen one is tabbable.
import { useId, useState, type KeyboardEvent } from "react";
import type { Health } from "../types";
import { CodeLine } from "./CodeLine";
import { CHAT_SAMPLE, healthSample } from "./codeSamples";

const TABS = [
  { id: "health", name: "GET /api/health" },
  { id: "chat", name: "POST /api/chat" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function CodeWindow({ health, error }: { health: Health | null; error: string }) {
  const [chosen, setChosen] = useState<TabId>("health");
  const prefix = useId().replace(/:/g, "");
  const lines = chosen === "chat" ? CHAT_SAMPLE : healthSample(health, error);

  const moveWithArrows = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const step = event.key === "ArrowRight" ? 1 : TABS.length - 1;
    const next = TABS[(TABS.findIndex((tab) => tab.id === chosen) + step) % TABS.length].id;
    setChosen(next);
    document.getElementById(`${prefix}-${next}-tab`)?.focus();
  };

  return (
    <div className="overflow-hidden rounded-2xl bg-ink shadow-2xl shadow-ink/25 ring-1 ring-ink/10">
      <div role="tablist" aria-label="API examples" className="flex items-end gap-1 border-b border-white/10 px-3 pt-3" onKeyDown={moveWithArrows}>
        {TABS.map((tab) => {
          const selected = tab.id === chosen;
          return (
            <button
              key={tab.id}
              id={`${prefix}-${tab.id}-tab`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${prefix}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setChosen(tab.id)}
              className={`cursor-pointer rounded-t-lg px-3.5 py-2 font-mono text-[12px] transition focus-visible:outline-2 focus-visible:outline-teal-300 ${
                selected ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.name}
            </button>
          );
        })}
        {chosen === "health" && health && (
          <span className="mb-2 ml-auto flex items-center gap-1.5 text-[11px] text-teal-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-300" /> live
          </span>
        )}
      </div>
      <pre
        id={`${prefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${prefix}-${chosen}-tab`}
        tabIndex={0}
        className="min-h-[22rem] whitespace-pre-wrap break-words p-5 font-mono text-[12.5px] leading-6 text-slate-300 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-300/60"
      >
        <code>
          {lines.map((line, index) => (
            <CodeLine key={`${chosen}${index}`} text={line} />
          ))}
        </code>
      </pre>
    </div>
  );
}
