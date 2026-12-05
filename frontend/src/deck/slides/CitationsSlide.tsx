// Slide 10: how a claim is tied to the exact text that supports it. The passage is quoted
// word for word from the Eliquis label, section 2.1, page 2, and the character range and
// the count of rectangles are the ones stored for it.
import { Canvas, Node, Wire, Wires } from "../diagram";
import { Slide } from "../Slide";

const ANSWER_LINES = ["100%", "88%"];
const PAGE_LINES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SHADED_LINES = [3, 4, 5, 6]; // the cited characters fall in four rectangles on the page
const KICKER = "text-[12.5px] font-semibold uppercase tracking-[0.1em] text-slate-500";

export function CitationsSlide() {
  return (
    <Slide
      section="Step 4 · Answer"
      title="Every claim points at the exact characters that support it"
      caption="If the passages do not hold the answer, the instruction is to say so and offer to pass the question to a person."
    >
      <Canvas height={416}>
        <Wires>
          <Wire points={[[300, 170], [380, 170]]} />
          <Wire points={[[800, 170], [880, 170]]} />
          <Wire points={[[340, 340], [340, 178]]} dashed head={false} />
          <Wire points={[[840, 340], [840, 178]]} dashed head={false} />
        </Wires>

        <div className="absolute rounded-xl border-2 border-slate-300 bg-white px-4 py-4" style={{ left: 0, top: 70, width: 300, height: 200 }}>
          <div className={KICKER}>The answer on screen</div>
          <div className="mt-4 space-y-3">
            {ANSWER_LINES.map((width) => (
              <div key={width} className="h-2.5 rounded-full bg-slate-200" style={{ width }} />
            ))}
            <div className="flex items-center gap-2.5">
              <div className="h-2.5 w-[62%] rounded-full bg-slate-200" />
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-white">1</span>
            </div>
          </div>
          <div className="mt-5 text-[14.5px] leading-snug text-slate-600">A numbered chip ends each claim. Clicking it opens the page.</div>
        </div>

        <div className="absolute rounded-xl border-2 border-slate-500 bg-white px-4 py-3.5" style={{ left: 380, top: 44, width: 420, height: 252 }}>
          <div className={KICKER}>A passage sent to the model</div>
          <div className="mt-0.5 text-[13.5px] text-slate-500">Eliquis label · section 2.1 · page 2 · 1,099 characters</div>
          <p className="mt-3 text-[15.5px] leading-[1.45] text-slate-400">
            …{" "}
            <span className="rounded bg-accent-soft px-0.5 text-ink">
              The recommended dose of ELIQUIS is 2.5 mg twice daily in patients with at least two of the following
              characteristics: • age greater than or equal to 80 years • body weight less than or equal to 60 kg •
              serum creatinine greater than or equal to 1.5 mg/dL
            </span>{" "}
            …
          </p>
          <div className="mt-3 flex items-center gap-2 font-mono text-[13.5px] text-ink">
            <span className="rounded bg-accent-soft px-1.5 py-0.5">characters 194 to 447</span>
            <span className="text-slate-500">the shaded text</span>
          </div>
        </div>

        <div className="absolute rounded-xl border-2 border-slate-300 bg-white px-5 py-4" style={{ left: 880, top: 30, width: 272, height: 280 }}>
          <div className={KICKER}>Page 2 of the PDF</div>
          <div className="mt-4 space-y-[11px]">
            {PAGE_LINES.map((line) => (
              <div key={line} className={`h-2 rounded-full ${SHADED_LINES.includes(line) ? "bg-accent/70" : "bg-slate-200"}`} />
            ))}
          </div>
        </div>

        <Node at={[140, 340]} size={[400, 76]} align="left" kicker="1 · From the API, not typed by the model" sub="Each piece of the answer arrives with the character range it relies on." />
        <Node at={[640, 340]} size={[400, 76]} align="left" kicker="2 · From the spans stored at indexing" sub="That range maps to a page and four rectangles, which the viewer shades." />
      </Canvas>
    </Slide>
  );
}
