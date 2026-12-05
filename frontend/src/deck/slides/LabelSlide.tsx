// Slide 3: the one piece of domain knowledge everything else rests on.
import { LIBRARY } from "../facts";
import { Card, Points, Slide } from "../parts";

const SECTIONS = [
  ["Boxed Warning", "the most serious risks, when there are any"],
  ["1 Indications and Usage", "what the drug is approved to treat"],
  ["2 Dosage and Administration", "how much, how often"],
  ["4 Contraindications", "who must not take it"],
  ["5 Warnings and Precautions", "serious risks and how to manage them"],
  ["6 Adverse Reactions", "side effects seen in studies"],
  ["7 Drug Interactions", "medicines that clash with it"],
  ["Medication Guide", "a plain-language version for patients"],
];

export function LabelSlide() {
  return (
    <Slide
      section="Background"
      title="What a drug “label” is"
      lead="Not the sticker on the bottle. It is the official document the FDA approves for a medicine, also called the prescribing information."
    >
      <div className="grid grid-cols-[1fr_1.1fr] gap-8">
        <div>
          <Points
            items={[
              <>Written by the manufacturer and approved by the FDA. It is the legal limit of what the company may claim.</>,
              <>Always the same 17 numbered sections, so software can rely on the structure instead of guessing.</>,
              <><b>On-label</b>: a use listed in section 1. <b>Off-label</b>: any other use.</>,
              <>Long and dense: the {LIBRARY.labels} labels in this demo are <b>{LIBRARY.pages} pages</b>, cut into <b>{LIBRARY.passages} searchable passages</b>.</>,
            ]}
          />
        </div>
        <Card title="The sections this project uses most">
          <table className="mt-1 w-full">
            <tbody>
              {SECTIONS.map(([name, meaning]) => (
                <tr key={name} className="border-b border-line last:border-0">
                  <td className="w-[250px] py-[5px] text-[16px] font-medium text-ink">{name}</td>
                  <td className="py-[5px] text-[16px] text-slate-600">{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </Slide>
  );
}
