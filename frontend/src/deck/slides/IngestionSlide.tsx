// Slide 7: how a label PDF becomes passages that know where they came from.
import { Code, Flow, Points, Slide } from "../parts";

const STEPS = [
  { name: "Read", text: "PyMuPDF gives each text block with its page and its rectangle on the page." },
  { name: "Find the structure", text: "Recognise the 17 fixed section headings. Skip the summary page and contents, which repeat the body." },
  { name: "Cut", text: "Passages of about 1,200 characters that never cross a section boundary." },
  { name: "Index", text: "Store each passage, then index it for keyword search and for meaning search." },
];

const PASSAGE = `section  "2.1"
title    "Dosage and Administration › Recommended Dose in Adult Patients"
page     2
text     "Reduction of Risk of Stroke and Systemic Embolism in …"   1,099 characters
spans    [ [194, 311, page 2, x0 324, y0 252, x1 578, y1 270], … ]
vector   384 numbers`;

export function IngestionSlide() {
  return (
    <Slide section="Preparing a label" title="From a PDF to passages that know where they came from">
      <Flow steps={STEPS} />
      <div className="mt-6 grid grid-cols-[1.25fr_1fr] gap-7">
        <div>
          <div className="mb-2 text-[14px] font-semibold uppercase tracking-wider text-slate-500">
            One stored passage, from the Eliquis label
          </div>
          <Code size={14}>{PASSAGE}</Code>
        </div>
        <Points
          size={17}
          items={[
            <>Cutting by <b>section</b>, not by a fixed size, means a passage is always about one topic and a citation can name it.</>,
            <><b>spans</b> record which characters came from which rectangle on which page. That is what makes highlighting possible later.</>,
            <>Headings are checked against the known section titles, so a table row like “10 mg tablets” is not mistaken for section 10.</>,
          ]}
        />
      </div>
    </Slide>
  );
}
