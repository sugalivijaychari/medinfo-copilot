// Slide 3: the one piece of domain knowledge everything else rests on, drawn as the
// anatomy of a label. The section titles are FDA's fixed format, as in backend/app/labels/headings.py.
import { Canvas, Node, Stat, Tag, Zone } from "../diagram";
import { LIBRARY } from "../facts";
import { Slide } from "../Slide";

const SECTIONS = [
  "Indications and Usage",
  "Dosage and Administration",
  "Dosage Forms and Strengths",
  "Contraindications",
  "Warnings and Precautions",
  "Adverse Reactions",
  "Drug Interactions",
  "Use in Specific Populations",
  "Drug Abuse and Dependence",
  "Overdosage",
  "Description",
  "Clinical Pharmacology",
  "Nonclinical Toxicology",
  "Clinical Studies",
  "References",
  "How Supplied/Storage and Handling",
  "Patient Counseling Information",
];
const RELIED_ON_MOST = [1, 2, 4, 5, 6, 7]; // what the product is for, the dose, and its risks
const ROWS_PER_COLUMN = 9;
const CELL = { width: 326, height: 34, rowStep: 40, columnStep: 340, left: 20, top: 88 };

export function LabelSlide() {
  return (
    <Slide
      section="Background"
      title="A drug label is one FDA document with 17 fixed sections"
      caption="Every label has the same numbered sections, so software can rely on the structure instead of guessing."
    >
      <Canvas height={456}>
        <Zone at={[0, 0]} size={[706, 456]} label="One label: the prescribing information for one medicine" />
        <div className="absolute flex items-center rounded-lg border border-slate-300 bg-white px-3 text-[15px] text-slate-700" style={{ left: 20, top: 40, width: 666, height: 36 }}>
          <b className="mr-2 text-ink">Boxed Warning</b> the most serious risks, when there are any
        </div>
        {SECTIONS.map((title, index) => {
          const number = index + 1;
          const reliedOn = RELIED_ON_MOST.includes(number);
          return (
            <div
              key={title}
              className={`absolute flex items-center rounded-lg border px-3 text-[15px] ${
                reliedOn ? "border-accent/60 bg-accent-soft font-semibold text-ink" : "border-line bg-white text-slate-600"
              }`}
              style={{
                left: CELL.left + Math.floor(index / ROWS_PER_COLUMN) * CELL.columnStep,
                top: CELL.top + (index % ROWS_PER_COLUMN) * CELL.rowStep,
                width: CELL.width,
                height: CELL.height,
              }}
            >
              <span className="w-7 tabular-nums text-slate-500">{number}</span>
              {title}
            </div>
          );
        })}
        <div className="absolute flex items-center rounded-lg border border-dashed border-slate-300 px-3 text-[15px] text-slate-600" style={{ left: 360, top: 408, width: 326, height: 34 }}>
          Medication Guide, for patients
        </div>

        <Node at={[746, 0]} size={[406, 104]} align="left" kicker="Section 1" title="Defines what is on-label" sub="A use listed there is on-label. Any other use is off-label." />
        <Node at={[746, 120]} size={[406, 104]} align="left" kicker="Sections 5 and 6" title="List the known risks" sub="A reported side effect is checked against them." />
        <div className="absolute flex items-center gap-2 text-[14px] text-slate-600" style={{ left: 746, top: 240 }}>
          <span className="h-3.5 w-3.5 rounded border border-accent/60 bg-accent-soft" />
          the sections this product relies on most
        </div>
        <Tag at={[949, 300]} strong>
          The library in this demo
        </Tag>
        <Stat at={[746, 322]} size={[114, 134]} value={LIBRARY.labels} label="labels" />
        <Stat at={[874, 322]} size={[118, 134]} value={LIBRARY.pages} label="pages" />
        <Stat at={[1006, 322]} size={[146, 134]} value={LIBRARY.passages} label="searchable passages" />
      </Canvas>
    </Slide>
  );
}
