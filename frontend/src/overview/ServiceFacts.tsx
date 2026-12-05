// How the service is set up and how it has performed, as a short list of named figures.
import type { Health, Overview } from "../types";

export function ServiceFacts({ health, overview }: { health: Health | null; overview: Overview }) {
  const { activity, library } = overview;
  const search = health?.retriever === "hybrid" ? "Keyword search and embeddings, fused by rank" : "Keyword search";
  const facts: [string, string][] = [
    ["Answering model", health?.model ?? "…"],
    ["Search", health ? search : "…"],
    ["Label library", `${library.labels} labels · ${library.pages.toLocaleString()} pages · ${library.passages.toLocaleString()} passages`],
    ["Median time to an answer", activity.median_seconds === null ? "No finished turn yet" : `${activity.median_seconds.toFixed(1)} s`],
    ["Tokens used by answers", `${activity.input_tokens.toLocaleString()} in · ${activity.output_tokens.toLocaleString()} out`],
  ];
  return (
    <dl className="divide-y divide-line">
      {facts.map(([name, value]) => (
        <div key={name} className="flex gap-4 py-2.5 text-[13px]">
          <dt className="w-44 shrink-0 text-slate-500">{name}</dt>
          <dd className="min-w-0 text-slate-800">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
