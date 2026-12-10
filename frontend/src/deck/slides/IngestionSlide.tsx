// Slide 7: how a label PDF becomes passages that know where they came from. The passage
// shown is a real one from the Eliquis label: section 2.1, page 2.
import { Canvas, Node, Wire, Wires, Zone } from "../diagram";
import { Slide } from "../Slide";

const PAGE_BLOCKS = [3, 2, 4]; // lines of text in each block drawn on the page
const HEADINGS = [
  { text: "Summary page and contents", skipped: true },
  { text: "1 Indications and Usage", skipped: false },
  { text: "2 Dosage and Administration", skipped: false },
  { text: "3 Dosage Forms and Strengths", skipped: false },
  { text: "… through section 17", skipped: false },
];
const PASSAGE = [
  ["section", "2.1"],
  ["page", "2"],
  ["text", "1,099 characters"],
  ["spans", "characters 194–311 → page 2, rectangle (324, 252)–(578, 270)"],
  ["vector", "384 numbers"],
];
const NOTE = "absolute text-center text-[14.5px] leading-snug text-slate-600";

export function IngestionSlide() {
  return (
    <Slide
      section="Preparing a label"
      title="A label PDF becomes passages that remember their page"
      legend={["store"]}
      caption="Spans record which characters came from which rectangle on which page. That is what makes highlighting possible later."
    >
      <Canvas height={380}>
        <Zone at={[0, 0]} size={[220, 380]} label="1 · Read the PDF" />
        <Zone at={[258, 0]} size={[270, 380]} label="2 · Find the structure" />
        <Zone at={[566, 0]} size={[318, 380]} label="3 · Cut into passages" />
        <Zone at={[922, 0]} size={[230, 380]} label="4 · Index twice" />
        <Wires>
          <Wire points={[[220, 170], [258, 170]]} />
          <Wire points={[[528, 170], [566, 170]]} />
          <Wire points={[[884, 170], [922, 170]]} />
        </Wires>

        {/* A page, with each block of text outlined: the reader returns every block with its rectangle. */}
        <div className="absolute space-y-2.5 rounded-lg border border-slate-300 bg-white p-3.5" style={{ left: 35, top: 46, width: 150, height: 216 }}>
          {PAGE_BLOCKS.map((lines, block) => (
            <div key={block} className="space-y-1.5 rounded border-2 border-dashed border-accent/60 p-1.5">
              {Array.from({ length: lines }, (_, line) => (
                <div key={line} className="h-1.5 rounded-full bg-slate-300" />
              ))}
            </div>
          ))}
        </div>
        <div className={NOTE} style={{ left: 14, top: 280, width: 192 }}>
          every block of text, with its page and its rectangle
        </div>

        {HEADINGS.map((heading, row) => (
          <div
            key={heading.text}
            className={`absolute flex items-center rounded-lg border px-3 text-[14.5px] ${
              heading.skipped ? "border-dashed border-slate-300 text-slate-400 line-through" : "border-line bg-white text-ink"
            }`}
            style={{ left: 276, top: 46 + row * 44, width: 234, height: 36 }}
          >
            {heading.text}
          </div>
        ))}
        <div className={NOTE} style={{ left: 272, top: 280, width: 242 }}>
          the 17 fixed headings are recognised; the summary repeats the body, so it is skipped
        </div>

        {/* One passage on top of a pile, with the fields stored for it. */}
        <div className="absolute rounded-xl border border-slate-300 bg-white" style={{ left: 596, top: 58, width: 270, height: 196 }} />
        <div className="absolute rounded-xl border border-slate-300 bg-white" style={{ left: 590, top: 52, width: 270, height: 196 }} />
        <div className="absolute rounded-xl border-2 border-slate-500 bg-white px-3.5 py-3" style={{ left: 584, top: 46, width: 270, height: 196 }}>
          <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">One stored passage</div>
          <table className="mt-1.5 font-mono text-[13.5px] leading-[1.35]">
            <tbody>
              {PASSAGE.map(([field, value]) => (
                <tr key={field} className="align-top">
                  <td className="pr-3 text-slate-500">{field}</td>
                  <td className="text-ink">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={NOTE} style={{ left: 584, top: 280, width: 282 }}>
          about 1,200 characters each, and never across a section boundary
        </div>

        <Node at={[940, 46]} size={[194, 98]} tone="store" icon="search" title="Keyword index" sub="exact words: BM25" />
        <Node at={[940, 164]} size={[194, 98]} tone="store" icon="database" title="Vector index" sub="384 numbers per passage" />
        <div className={NOTE} style={{ left: 934, top: 280, width: 206 }}>
          the embedding model runs in our own code, with no outside service
        </div>
      </Canvas>
    </Slide>
  );
}
