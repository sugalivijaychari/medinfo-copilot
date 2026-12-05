// The audience switch in miniature, with what each choice changes in the answer.
import { AUDIENCES } from "../../chat/audiences";
import { Icon } from "../../ui/Icon";

export function AudienceIllustration() {
  return (
    <ul className="space-y-2">
      {AUDIENCES.map((audience, index) => (
        <li
          key={audience.id}
          className={`flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ${index === 0 ? "ring-accent/40" : "ring-line"}`}
        >
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${index === 0 ? "bg-accent-soft text-accent" : "bg-slate-100 text-slate-500"}`}>
            <Icon name={index === 0 ? "people" : "person"} size={16} />
          </span>
          <span className="min-w-0">
            <span className="block text-[12.5px] font-medium text-ink">{audience.label}</span>
            <span className="block truncate text-[11.5px] text-slate-500">{audience.note}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
