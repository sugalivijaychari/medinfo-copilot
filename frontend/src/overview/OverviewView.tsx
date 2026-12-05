// The first screen: what has been asked, what became of it, and what is waiting for a person.
import { API_REFERENCE } from "../api";
import { DECK_ROUTE } from "../route";
import type { Health, QueueCount } from "../types";
import { PageHeader } from "../ui/PageHeader";
import { Panel } from "../ui/Panel";
import { LatestTurns } from "./LatestTurns";
import { OutcomeBars } from "./OutcomeBars";
import { QueueTable } from "./QueueTable";
import { ServiceFacts } from "./ServiceFacts";
import { StatTile } from "./StatTile";
import { useOverview } from "./useOverview";

const LINK = "cursor-pointer whitespace-nowrap text-xs font-medium text-accent hover:underline";
const day = (iso: string) => new Date(iso).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
const sum = (queue: QueueCount[], pick: (row: QueueCount) => number) => queue.reduce((total, row) => total + pick(row), 0);
// Both rows of panels share these columns, so their edges line up whatever the panels hold.
const TWO_PANELS = "grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]";

export function OverviewView({
  health,
  onAsk,
  onOpenQueue,
  onOpenAudit,
}: {
  health: Health | null;
  onAsk: () => void;
  onOpenQueue: () => void;
  onOpenAudit: () => void;
}) {
  const { overview, latest, loadedAt, error, refresh } = useOverview();
  const whose = overview?.scope === "everyone" ? "every visitor's" : "your own";
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <PageHeader title="Overview" description={`What has been asked and what became of it. These figures cover ${whose} conversations.`}>
        {loadedAt && <span className="text-xs text-slate-400">Updated {loadedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
        <button onClick={refresh} className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-[13px] text-slate-600 hover:bg-slate-50">
          Refresh
        </button>
        <button onClick={onAsk} className="cursor-pointer rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-white hover:brightness-110">
          Ask a question
        </button>
      </PageHeader>

      <div className="scroll-slim flex-1 overflow-auto">
        <div className="mx-auto max-w-6xl space-y-5 px-8 py-6">
          {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">The overview could not be loaded: {error}</div>}
          {overview && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                  label="Messages asked"
                  value={overview.activity.turns.toLocaleString()}
                  note={overview.activity.first_turn_at ? `since ${day(overview.activity.first_turn_at)}` : "none yet"}
                />
                <StatTile
                  label="Answered from the label"
                  value={(overview.activity.outcomes.find((row) => row.outcome === "label_question")?.turns ?? 0).toLocaleString()}
                  note={`${overview.activity.answered_with_citations} quote the label's own text`}
                />
                <StatTile
                  label="Cases opened for people"
                  value={sum(overview.queue, (row) => row.new + row.in_review + row.submitted + row.closed).toLocaleString()}
                  note="by routing code, never by the model"
                />
                <StatTile
                  label="Cases waiting for review"
                  value={sum(overview.queue, (row) => row.new + row.in_review).toLocaleString()}
                  note={`${sum(overview.queue, (row) => row.new)} new · ${sum(overview.queue, (row) => row.in_review)} in review`}
                  action="Open the queue"
                  onAction={onOpenQueue}
                />
              </div>

              <div className={TWO_PANELS}>
                <Panel title="What became of each message" note="Every message ends in exactly one of these.">
                  {overview.activity.turns === 0 ? (
                    <p className="py-6 text-sm text-slate-500">Nothing has been asked yet. The first question will appear here.</p>
                  ) : (
                    <OutcomeBars outcomes={overview.activity.outcomes} turns={overview.activity.turns} />
                  )}
                </Panel>
                <Panel title="Review queue" note="Cases by kind and by where they are in review." action={<button onClick={onOpenQueue} className={LINK}>Open the queue →</button>}>
                  <QueueTable queue={overview.queue} />
                </Panel>
              </div>

              <div className={TWO_PANELS}>
                <Panel title="Latest messages" note="Newest first. The audit trail has the answer and the cited text for each." action={<button onClick={onOpenAudit} className={LINK}>Open the audit trail →</button>}>
                  {latest.length === 0 ? <p className="py-6 text-sm text-slate-500">No messages yet.</p> : <LatestTurns rows={latest} />}
                </Panel>
                <Panel
                  title="Service"
                  note="How it is set up, and how it has performed."
                  action={
                    <span className="flex gap-3">
                      <a href={API_REFERENCE} target="_blank" rel="noreferrer" className={LINK}>API reference ↗</a>
                      <a href={DECK_ROUTE} target="_blank" rel="noreferrer" className={LINK}>Presentation ↗</a>
                    </span>
                  }
                >
                  <ServiceFacts health={health} overview={overview} />
                </Panel>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
