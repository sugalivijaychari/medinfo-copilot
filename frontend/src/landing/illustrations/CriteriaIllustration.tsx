// The adverse event checklist in miniature, as a reviewer sees it on a complete case.
import { CRITERIA } from "../../cases/vocabulary";
import { Icon } from "../../ui/Icon";

export function CriteriaIllustration() {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-line">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">Minimum criteria</span>
        <span className="text-[11px] font-medium text-emerald-700">All four present</span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {CRITERIA.map(([key, label]) => (
          <li key={key} className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[12px] text-emerald-900">
            <Icon name="check" size={13} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
