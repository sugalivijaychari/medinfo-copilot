// One headline number: what it counts, the number, and one line of context.
export function StatTile({
  label,
  value,
  note,
  action,
  onAction,
}: {
  label: string;
  value: string;
  note: string;
  action?: string; // where the number leads, as a link under it
  onAction?: () => void;
}) {
  return (
    <div className="rounded-xl border border-line bg-white px-5 py-4">
      <div className="text-[13px] text-slate-500">{label}</div>
      <div className="mt-2 text-[32px] font-semibold leading-none text-ink">{value}</div>
      <div className="mt-2 text-xs text-slate-500">{note}</div>
      {action && (
        <button onClick={onAction} className="mt-2 cursor-pointer text-xs font-medium text-accent hover:underline">
          {action} →
        </button>
      )}
    </div>
  );
}
