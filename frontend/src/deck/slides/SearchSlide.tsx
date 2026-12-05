// Slide 8: why two kinds of search, and how their results are merged.
import { LIBRARY } from "../facts";
import { Card, Code, Slide, Takeaway } from "../parts";

const FUSION = `score(passage) = 1 / (60 + rank in keyword list)
               + 1 / (60 + rank in meaning list)`;

export function SearchSlide() {
  return (
    <Slide
      section="Step 3 · Retrieval"
      title="Two searches, because each misses what the other finds"
    >
      <div className="grid grid-cols-2 gap-5">
        <Card title="Keyword search: BM25" accent>
          Scores a passage by how often the question's words appear in it, weighting rare words more and long
          passages less. Exact on drug names, doses and codes such as “2.5 mg” or “CYP3A4”.
          <div className="mt-1.5 text-slate-500">Blind to rewording.</div>
        </Card>
        <Card title="Meaning search: embeddings" accent>
          A small model turns each passage into 384 numbers that place similar meanings close together. A question
          about “kidney problems” lands near passages on “renal impairment”.
          <div className="mt-1.5 text-slate-500">Vague on exact numbers and codes.</div>
        </Card>
      </div>
      <div className="mt-5 grid grid-cols-[1fr_1.1fr] items-center gap-6">
        <Code size={15}>{FUSION}</Code>
        <div className="text-[17px] leading-snug text-slate-600">
          <b className="text-ink">Reciprocal Rank Fusion.</b> Only the rank in each list is used, so the two scoring
          scales never have to be compared. The top 8 passages go to the model. Each passage is indexed with its
          product and section title in front, and results are limited to the product the question names.
        </div>
      </div>
      <div className="mt-5">
        <Takeaway>
          No vector database: {LIBRARY.passages} vectors fit in one matrix, and a search is one matrix multiplication. The search
          sits behind a single function that a managed store can replace when the library grows.
        </Takeaway>
      </div>
    </Slide>
  );
}
