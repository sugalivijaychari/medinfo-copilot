// The left column: the screens, the two references, and who is signed in.
import { API_REFERENCE } from "../api";
import { DECK_ROUTE } from "../route";
import type { AccessState, Health } from "../types";
import { AccountStatus } from "./AccountStatus";
import { NavIcon, type NavIconName } from "./NavIcon";

export type View = "overview" | "chat" | "cases" | "audit" | "library";

const SCREENS: { view: View; label: string; icon: NavIconName }[] = [
  { view: "overview", label: "Overview", icon: "overview" },
  { view: "chat", label: "Ask a question", icon: "chat" },
  { view: "cases", label: "Review queue", icon: "queue" },
  { view: "audit", label: "Audit trail", icon: "audit" },
  { view: "library", label: "Label library", icon: "library" },
];
const REFERENCES: { href: string; label: string; icon: NavIconName }[] = [
  { href: API_REFERENCE, label: "API reference", icon: "code" },
  { href: DECK_ROUTE, label: "Presentation", icon: "slides" },
];
const ENTRY = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition";
const IDLE = "text-slate-300 hover:bg-white/6 hover:text-white";
const HEADING = "px-3 pb-1.5 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-500";

export function Sidebar({
  view,
  onView,
  newCases,
  labels,
  visitor,
  health,
  unreachable,
  onSignOut,
}: {
  view: View;
  onView: (view: View) => void;
  newCases: number; // cases nobody has started reviewing
  labels: number;
  visitor: AccessState;
  health: Health | null;
  unreachable: boolean;
  onSignOut: () => void;
}) {
  return (
    <aside className="flex w-[244px] shrink-0 flex-col bg-ink text-white">
      <div className="flex items-center gap-2.5 px-5 pb-2 pt-5">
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

      <nav className="flex-1 overflow-auto px-2" aria-label="Screens">
        <div className={HEADING}>Workspace</div>
        {SCREENS.map((screen) => (
          <button
            key={screen.view}
            onClick={() => onView(screen.view)}
            aria-current={view === screen.view ? "page" : undefined}
            className={`${ENTRY} cursor-pointer ${view === screen.view ? "bg-white/12 font-medium text-white" : IDLE}`}
          >
            <NavIcon name={screen.icon} />
            <span className="flex-1">{screen.label}</span>
            {screen.view === "cases" && newCases > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-semibold text-ink" title="New cases">
                {newCases}
              </span>
            )}
            {screen.view === "library" && <span className="text-[11px] tabular-nums text-slate-500">{labels}</span>}
          </button>
        ))}

        <div className={HEADING}>Reference</div>
        {/* Each opens in a new tab, so the conversation in this one is not lost. */}
        {REFERENCES.map((reference) => (
          <a key={reference.href} href={reference.href} target="_blank" rel="noreferrer" className={`${ENTRY} ${IDLE}`}>
            <NavIcon name={reference.icon} />
            <span className="flex-1">{reference.label}</span>
            <NavIcon name="external" className="h-3.5 w-3.5 text-slate-500" />
          </a>
        ))}
      </nav>

      <AccountStatus visitor={visitor} health={health} unreachable={unreachable} onSignOut={onSignOut} />
    </aside>
  );
}
