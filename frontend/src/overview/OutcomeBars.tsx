// What became of every message: one bar per outcome, longest first, each with its count and share.
import type { Overview } from "../types";
import { OUTCOMES } from "../ui/outcomes";

const ROOM_FOR_THE_FIGURES = "6.5rem"; // kept free to the right of the longest bar

export function OutcomeBars({ outcomes, turns }: { outcomes: Overview["activity"]["outcomes"]; turns: number }) {
  // The sort is stable, so outcomes with equal counts keep the order the API sends them in.
  const ranked = [...outcomes].sort((first, second) => second.turns - first.turns);
  const most = Math.max(...ranked.map((row) => row.turns), 1);
  return (
    <div className="grid grid-cols-[minmax(0,13rem)_1fr] items-center gap-x-4 gap-y-3.5">
      {ranked.map((row) => {
        const share = turns ? Math.round((row.turns / turns) * 100) : 0;
        const length = `calc((100% - ${ROOM_FOR_THE_FIGURES}) * ${row.turns / most})`;
        return (
          <div key={row.outcome} className="contents" title={`${row.turns} of ${turns} messages (${share}%)`}>
            <div className="truncate text-[13px] text-slate-700">{OUTCOMES[row.outcome].label}</div>
            <div className="flex items-center gap-2.5">
              {/* Square at the baseline, rounded at the end the value is read from. */}
              {row.turns > 0 && <div className={`h-3.5 rounded-r ${OUTCOMES[row.outcome].bar}`} style={{ width: length }} />}
              <span className={`whitespace-nowrap text-[13px] ${row.turns ? "text-ink" : "text-slate-400"}`}>
                <span className="font-semibold">{row.turns}</span>
                {row.turns > 0 && <span className="text-slate-500"> · {share}%</span>}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
