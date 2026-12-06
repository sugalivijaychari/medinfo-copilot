// Four numbers under the hero. The first two are read from the running service, so they are
// the library as it stands; the other two are fixed by the design (pipeline.py and routing.py).
// While the service is being asked, its two places wait; if it does not answer, they are left out.
import type { Health } from "../types";

const DESIGN = [
  { value: "5", label: "fixed steps behind every answer" },
  { value: "3", label: "kinds of case opened by code, for people to review" },
];

export function ProofBar({ health, error }: { health: Health | null; error: string }) {
  const searched = health?.retriever === "hybrid" ? "searched by keyword and by meaning" : "searched by keyword";
  const library = health
    ? [
        { value: health.documents.toLocaleString(), label: "FDA-approved labels in the library" },
        { value: health.chunks.toLocaleString(), label: `label passages, ${searched}` },
      ]
    : [];
  const waiting = !health && !error;
  return (
    <div className="border-t border-white/10 bg-white/[0.03]">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 px-6 lg:grid-cols-4">
        {waiting &&
          [0, 1].map((place) => (
            <div key={place} className="py-7" aria-hidden="true">
              <div className="h-8 w-16 animate-pulse rounded-md bg-white/10" />
              <div className="mt-2 h-3 w-40 animate-pulse rounded bg-white/10" />
            </div>
          ))}
        {[...library, ...DESIGN].map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse py-7">
            <dt className="mt-1 text-sm leading-snug text-slate-400">{fact.label}</dt>
            <dd className="text-3xl font-semibold tabular-nums tracking-tight text-white">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
