// Slide 9: why there are two kinds of search, and how their results are merged. The two
// rankings are an invented example; the merged order is worked out from them here with
// the same formula the search uses.
import { Canvas, Node, Tag, Wire, Wires } from "../diagram";
import { LIBRARY } from "../facts";
import { Slide } from "../Slide";

const FUSION_CONSTANT = 60; // the k of Reciprocal Rank Fusion, as in backend/app/retrieval/index.py
const BY_WORDS = ["C", "A", "F", "D"];
const BY_MEANING = ["A", "E", "C", "B"];
const SHOWN_AFTER_FUSION = 4;
const ROW_STEP = 40;

/** Passage names ordered by the sum, over the rankings, of 1 / (60 + position). */
function fused(rankings: string[][]): string[] {
  const scores = new Map<string, number>();
  for (const ranking of rankings) {
    ranking.forEach((name, index) => scores.set(name, (scores.get(name) ?? 0) + 1 / (FUSION_CONSTANT + index + 1)));
  }
  return [...scores.keys()].sort((first, second) => (scores.get(second) ?? 0) - (scores.get(first) ?? 0));
}

function row(name: string, position: number, left: number, top: number, width: number) {
  const inBoth = BY_WORDS.includes(name) && BY_MEANING.includes(name);
  return (
    <div
      key={name}
      className={`absolute flex items-center rounded-lg border px-3 text-[15px] ${
        inBoth ? "border-accent/60 bg-accent-soft font-semibold text-ink" : "border-line bg-white text-slate-700"
      }`}
      style={{ left, top: top + position * ROW_STEP, width, height: 34 }}
    >
      <span className="w-6 tabular-nums text-slate-500">{position + 1}</span>
      Passage {name}
    </div>
  );
}

export function SearchSlide() {
  return (
    <Slide
      section="Step 3 · Retrieve"
      title="Two searches, fused: each finds what the other misses"
      legend={["code", "outside"]}
      caption={`No vector database: ${LIBRARY.passages} vectors fit in one matrix, so a meaning search is one matrix multiplication.`}
    >
      <Canvas height={424}>
        <Wires>
          <Wire points={[[170, 218], [200, 218], [200, 100], [230, 100]]} />
          <Wire points={[[170, 218], [200, 218], [200, 336], [230, 336]]} />
          <Wire points={[[480, 100], [540, 100]]} />
          <Wire points={[[480, 336], [540, 336]]} />
          <Wire points={[[670, 100], [705, 100], [705, 195], [740, 195]]} />
          <Wire points={[[670, 336], [705, 336], [705, 241], [740, 241]]} />
          <Wire points={[[950, 218], [1012, 218]]} />
        </Wires>
        <Node at={[0, 170]} size={[170, 96]} tone="outside" title="The question" sub="as one clear search query" />
        <Node at={[230, 40]} size={[250, 120]} tone="code" icon="search" kicker="BM25" title="Keyword search" sub="Exact on names, doses and codes. Blind to rewording." />
        <Node at={[230, 276]} size={[250, 120]} tone="code" icon="search" kicker="Embeddings" title="Meaning search" sub="Finds a rewording. Vague on exact numbers." />

        <Tag at={[605, 4]} strong>
          ranked by words
        </Tag>
        {BY_WORDS.map((name, position) => row(name, position, 540, 23, 130))}
        <Tag at={[605, 240]} strong>
          ranked by meaning
        </Tag>
        {BY_MEANING.map((name, position) => row(name, position, 540, 259, 130))}

        <Node at={[740, 158]} size={[210, 120]} tone="code" kicker="Reciprocal Rank Fusion" title="Merge by rank" sub="score = 1 / (60 + rank), added across both lists" />

        <Tag at={[1082, 100]} strong>
          sent to the model
        </Tag>
        {fused([BY_WORDS, BY_MEANING])
          .slice(0, SHOWN_AFTER_FUSION)
          .map((name, position) => row(name, position, 1012, 120, 140))}
        <div className="absolute text-center text-[14px] text-slate-600" style={{ left: 1012, top: 284, width: 140 }}>
          … the top 8 in all
        </div>
        <div className="absolute flex items-center gap-2 text-[14px] text-slate-600" style={{ left: 740, top: 300 }}>
          <span className="h-3.5 w-3.5 rounded border border-accent/60 bg-accent-soft" />
          found by both searches
        </div>
      </Canvas>
    </Slide>
  );
}
