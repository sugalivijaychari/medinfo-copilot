// The routing decision as a diagram: the model fills in a form about the message, then plain code
// opens a case for each obligation it finds. The three rules are those of open_cases in
// backend/app/routing.py; the kinds of case wear the colours the review queue gives them.
import { KINDS } from "../cases/vocabulary";
import { Icon, type IconName } from "../ui/Icon";

const FLOW: { icon: IconName; name: string; does: string }[] = [
  { icon: "person", name: "A message", does: "from a doctor or a patient" },
  { icon: "model", name: "Triage", does: "the model fills in a form" },
  { icon: "code", name: "Routing", does: "plain code decides" },
];

// The id prefixes are those store/cases.py gives each kind.
const RULES = [
  { when: "asks about an unapproved use", opens: KINDS.mi_request.label, dot: KINDS.mi_request.dot, id: "MIR" },
  { when: "describes a side effect", opens: `${KINDS.adverse_event.label} case`, dot: KINDS.adverse_event.dot, id: "AE" },
  { when: "reports a product defect", opens: KINDS.product_complaint.label, dot: KINDS.product_complaint.dot, id: "PQC" },
];

export function RoutingDiagram() {
  return (
    <figure className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        {FLOW.map((step, index) => (
          <div key={step.name} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3 self-stretch rounded-xl border border-white/10 bg-ink-soft px-3.5 py-3 sm:flex-col sm:gap-2 sm:text-center">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-teal-300">
                <Icon name={step.icon} size={17} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">{step.name}</span>
                <span className="block text-xs leading-snug text-slate-400">{step.does}</span>
              </span>
            </div>
            {index < FLOW.length - 1 && (
              <span aria-hidden="true" className="flex justify-center text-slate-500 sm:block">
                <span className="block rotate-90 sm:rotate-0">
                  <Icon name="arrow" size={16} />
                </span>
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Code opens a case for each rule</div>
      <ul className="mt-3 space-y-2">
        {RULES.map((rule) => (
          <li key={rule.id} className="grid grid-cols-1 items-center gap-2 rounded-xl bg-white/[0.03] px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4">
            <span className="text-sm text-slate-300">If it {rule.when}</span>
            <span aria-hidden="true" className="hidden text-slate-500 sm:block">
              <Icon name="arrow" size={14} />
            </span>
            <span className="flex items-center gap-2.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${rule.dot}`} />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">{rule.opens}</span>
                <code className="block font-mono text-[10.5px] text-slate-400">{rule.id}-…</code>
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm leading-relaxed">
        <p className="flex gap-3 text-slate-300">
          <span className="mt-0.5 text-teal-300">
            <Icon name="check" size={16} />
          </span>
          Then the answer is written from the label passages, with a citation on every claim. A message can open a case and
          still be answered.
        </p>
        <p className="flex gap-3 text-slate-300">
          <span className="mt-0.5 text-red-300">
            <Icon name="alert" size={16} />
          </span>
          If it sounds like an emergency, the first thing shown is to call 911 or go to the nearest emergency room.
        </p>
      </div>
      <figcaption className="sr-only">
        A message is classified by the language model, then plain code opens a Medical Information request, an adverse
        event case or a quality complaint for each rule the message meets.
      </figcaption>
    </figure>
  );
}
