// The foot of the sidebar: who is signed in, what they have left, and whether the assistant is connected.
import type { AccessState, Health } from "../types";

function allowance(visitor: AccessState): string {
  if (visitor.is_owner) return "Owner · no question limit";
  const ends = visitor.access_expires_at ? new Date(visitor.access_expires_at) : null;
  const until = ends?.toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });
  return `${visitor.questions_left} questions left · until ${until}`;
}

function connection(health: Health | null, unreachable: boolean): { tone: string; text: string } {
  if (unreachable) return { tone: "bg-red-400", text: "The API is not reachable" };
  if (!health) return { tone: "bg-slate-500", text: "Connecting…" };
  if (!health.api_key_configured) return { tone: "bg-red-400", text: "No API key configured" };
  const search = health.retriever === "hybrid" ? "keyword + embedding search" : "keyword search";
  return { tone: "bg-emerald-400", text: `${health.model} · ${search}` };
}

export function AccountStatus({
  visitor,
  health,
  unreachable,
  onSignOut,
}: {
  visitor: AccessState;
  health: Health | null;
  unreachable: boolean;
  onSignOut: () => void;
}) {
  const status = connection(health, unreachable);
  return (
    <div className="border-t border-white/10 px-5 py-4 text-xs leading-relaxed text-slate-400">
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[13px] font-medium text-slate-100">{visitor.first_name}</span>
        <button onClick={onSignOut} className="cursor-pointer text-slate-400 hover:text-white">
          Sign out
        </button>
      </div>
      <div>{allowance(visitor)}</div>
      <div className="mt-3 flex items-start gap-2">
        <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${status.tone}`} />
        <span>{status.text}</span>
      </div>
    </div>
  );
}
