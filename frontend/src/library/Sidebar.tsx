// The left column: navigation, the label library and the connection status.
import { DECK_ROUTE } from "../route";
import type { AccessState, DocumentInfo, Health } from "../types";

export type View = "chat" | "cases" | "audit";

const NAVIGATION: { view: View; label: string }[] = [
  { view: "chat", label: "Ask a question" },
  { view: "cases", label: "Safety & MI queue" },
  { view: "audit", label: "Audit trail" },
];

export function Sidebar({
  view,
  onView,
  newCases,
  documents,
  health,
  unreachable,
  uploading,
  notice,
  onUpload,
  onOpen,
  onRemove,
  visitor,
  onSignOut,
}: {
  view: View;
  onView: (view: View) => void;
  newCases: number;
  documents: DocumentInfo[];
  health: Health | null;
  unreachable: boolean;
  uploading: string;
  notice: string;
  onUpload: () => void;
  onOpen: (document: DocumentInfo) => void;
  onRemove: (document: DocumentInfo) => void;
  visitor: AccessState;
  onSignOut: () => void;
}) {
  return (
    <aside className="flex w-[272px] shrink-0 flex-col bg-ink text-white">
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
        <div>
          <div className="text-[15px] font-semibold leading-tight">MedInfo Copilot</div>
          <div className="text-[11px] text-slate-400">Label-grounded medical information</div>
        </div>
      </div>

      <nav className="space-y-0.5 px-3">
        {NAVIGATION.map((item) => (
          <button
            key={item.view}
            onClick={() => onView(item.view)}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
              view === item.view ? "bg-white/12 font-medium text-white" : "text-slate-300 hover:bg-white/6 hover:text-white"
            }`}
          >
            <span className="flex-1">{item.label}</span>
            {item.view === "cases" && newCases > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-semibold text-ink">{newCases}</span>
            )}
          </button>
        ))}
        {/* A new tab, so the conversation in this one is not lost. */}
        <a
          href={DECK_ROUTE}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-300 transition hover:bg-white/6 hover:text-white"
        >
          <span className="flex-1">Presentation</span>
          <span className="text-slate-500">↗</span>
        </a>
      </nav>

      <div className="mt-5 flex items-center justify-between px-5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Label library</span>
        <button
          onClick={onUpload}
          disabled={!!uploading}
          className="cursor-pointer rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium hover:bg-white/20 disabled:opacity-50"
        >
          + Upload PDF
        </button>
      </div>
      <div className="scroll-slim mt-2 flex-1 space-y-1 overflow-auto px-3 pb-3">
        {uploading && (
          <div className="flex items-center gap-2 rounded-lg bg-white/6 px-3 py-2 text-xs text-slate-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" /> Reading and indexing {uploading}…
          </div>
        )}
        {notice && <div className="rounded-lg bg-white/6 px-3 py-2 text-xs text-slate-300">{notice}</div>}
        {documents.length === 0 && !uploading && (
          <p className="px-2 py-3 text-xs leading-relaxed text-slate-400">
            No labels loaded. Upload a prescribing information PDF to start asking questions.
          </p>
        )}
        {documents.map((document) => (
          <LabelEntry
            key={document.id}
            document={document}
            onOpen={onOpen}
            onRemove={visitor.is_owner ? onRemove : undefined}
          />
        ))}
      </div>

      <div className="border-t border-white/10 px-5 py-3 text-[11px] leading-relaxed text-slate-400">
        <VisitorStatus visitor={visitor} onSignOut={onSignOut} />
        <ConnectionStatus health={health} unreachable={unreachable} />
      </div>
    </aside>
  );
}

function LabelEntry({
  document,
  onOpen,
  onRemove,
}: {
  document: DocumentInfo;
  onOpen: (document: DocumentInfo) => void;
  onRemove?: (document: DocumentInfo) => void; // only the owner may remove a label
}) {
  return (
    <div className="group rounded-lg px-3 py-2 hover:bg-white/6">
      <div className="flex items-baseline gap-2">
        <button
          onClick={() => onOpen(document)}
          className="min-w-0 flex-1 cursor-pointer truncate text-left text-sm font-medium hover:underline"
          title="Open label"
        >
          {document.brand}
        </button>
        {onRemove && (
          <button
            onClick={() => onRemove(document)}
            className="hidden cursor-pointer text-xs text-slate-400 hover:text-red-300 group-hover:block"
            title="Remove label"
          >
            ✕
          </button>
        )}
      </div>
      <div className="truncate text-[11px] text-slate-400">
        {document.generic || document.filename} · {document.pages} pp · {document.chunk_count} passages
      </div>
      <div className="text-[11px] text-slate-500">
        {document.revised ? `Label revised ${document.revised}` : "Revision date not found"}
        {!document.structured && " · unstructured PDF"}
      </div>
    </div>
  );
}

function ConnectionStatus({ health, unreachable }: { health: Health | null; unreachable: boolean }) {
  if (unreachable) return <span className="text-red-300">API not reachable on :8000</span>;
  if (!health) return <>Connecting…</>;
  return (
    <>
      <div className="flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${health.api_key_configured ? "bg-emerald-400" : "bg-red-400"}`} />
        {health.api_key_configured ? health.model : "No API key configured"}
      </div>
      <div>Retrieval: {health.retriever === "hybrid" ? "BM25 + embeddings" : "BM25"}</div>
    </>
  );
}

function VisitorStatus({ visitor, onSignOut }: { visitor: AccessState; onSignOut: () => void }) {
  const ends = visitor.access_expires_at ? new Date(visitor.access_expires_at) : null;
  const allowance = visitor.is_owner
    ? "Owner · no question limit"
    : `${visitor.questions_left} questions left · until ${ends?.toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}`;
  return (
    <div className="mb-2 border-b border-white/10 pb-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-slate-200">{visitor.first_name}</span>
        <button onClick={onSignOut} className="cursor-pointer text-slate-400 hover:text-white">
          Sign out
        </button>
      </div>
      <div>{allowance}</div>
    </div>
  );
}
