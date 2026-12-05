// The review queue as a grid: each kind of case against where it is in review.
import { KINDS, STATUSES } from "../cases/vocabulary";
import type { QueueCount } from "../types";

const total = (row: QueueCount) => STATUSES.reduce((sum, entry) => sum + row[entry.status], 0);

export function QueueTable({ queue }: { queue: QueueCount[] }) {
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="border-b border-line text-[11px] uppercase tracking-wider text-slate-500">
          <th className="py-2 text-left font-semibold">Kind</th>
          {STATUSES.map((entry) => (
            <th key={entry.status} className="whitespace-nowrap py-2 pl-3 text-right font-semibold">
              {entry.label}
            </th>
          ))}
          <th className="py-2 pl-3 text-right font-semibold">Total</th>
        </tr>
      </thead>
      <tbody>
        {queue.map((row) => (
          <tr key={row.kind} className="border-b border-line last:border-0">
            <td className="py-2.5 text-slate-700">
              <span className={`mr-2 inline-block h-2 w-2 rounded-full ${KINDS[row.kind].dot}`} />
              {KINDS[row.kind].label}
            </td>
            {STATUSES.map((entry) => (
              <td key={entry.status} className={`py-2.5 pl-3 text-right tabular-nums ${row[entry.status] ? "text-ink" : "text-slate-300"}`}>
                {row[entry.status]}
              </td>
            ))}
            <td className="py-2.5 pl-3 text-right font-semibold tabular-nums text-ink">{total(row)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
