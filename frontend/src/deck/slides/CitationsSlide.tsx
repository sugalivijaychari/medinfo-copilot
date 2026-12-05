// Slide 10: how an answer is tied to the exact text that supports it.
import { Code, Points, Slide } from "../parts";

const CITATION = `document_index    0            the first passage sent
start_char_index  194
end_char_index    447
cited_text        "The recommended dose of ELIQUIS is 2.5 mg twice daily …"`;

export function CitationsSlide() {
  return (
    <Slide section="Step 4 · Grounded answer" title="An answer cannot cite text that is not there">
      <div className="grid grid-cols-[1fr_1.2fr] gap-7">
        <Points
          size={19}
          items={[
            <>Each retrieved passage is sent to the model as a <b>citable document</b>, its text untouched.</>,
            <>The reply comes back in pieces. Each piece carries the <b>character range</b> of the passage it relies on. The API produces this; the model does not type references.</>,
            <>That range is looked up in the passage's stored <b>spans</b>, which gives a page and rectangles. One click opens the PDF with the sentence highlighted.</>,
            <>If the passages do not hold the answer, the instruction is to say so and offer to pass the question to a person.</>,
          ]}
        />
        <div>
          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="text-[13px] font-semibold uppercase tracking-wider text-accent">
              The passage, word for word · Eliquis label, section 2.1, page 2
            </div>
            <p className="mt-2 text-[17px] leading-snug text-slate-700">
              “The recommended dose of ELIQUIS is 2.5 mg twice daily in patients with at least two of the following
              characteristics: • age greater than or equal to 80 years • body weight less than or equal to 60 kg •
              serum creatinine greater than or equal to 1.5 mg/dL”
            </p>
          </div>
          <div className="mb-2 mt-4 text-[14px] font-semibold uppercase tracking-wider text-slate-500">
            The citation that points at it
          </div>
          <Code size={14}>{CITATION}</Code>
          <p className="mt-3 text-[16px] leading-snug text-slate-600">
            Characters 194 to 447 fall in four text blocks on page 2, the first at (324, 252) to (578, 270). Those
            rectangles are what the viewer shades.
          </p>
        </div>
      </div>
    </Slide>
  );
}
