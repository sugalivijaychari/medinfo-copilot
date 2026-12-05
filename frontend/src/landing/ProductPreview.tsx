// Section: the product shown in use, with the three things to notice numbered under the picture.
import { Marker } from "./Marker";
import { PreviewWindow } from "./PreviewWindow";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";

const NOTICE = [
  {
    title: "Ask in plain words",
    text: "As a healthcare professional, or as a patient for plain-language wording. The facts stay the same.",
  },
  {
    title: "Read a cited answer",
    text: "Each claim ends in a numbered chip. The API ties it to the label's own text; the model does not type it.",
  },
  {
    title: "Check the source",
    text: "One click opens the label on the right page, with the cited lines highlighted.",
  },
];

export function ProductPreview() {
  return (
    <Section id="product" surface="paper">
      <SectionHeading
        id="product-title"
        kicker="See it work"
        title="Every claim opens the page it came from"
        text="Ask a question and each sentence of the answer carries a numbered chip. Click it, and the label opens beside the answer at the supporting lines."
        centred
      />
      <div className="mt-12">
        <PreviewWindow />
      </div>
      <ol className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {NOTICE.map((point, index) => (
          <li key={point.title} className="flex gap-3">
            <Marker n={index + 1} />
            <div>
              <h3 className="text-[15px] font-semibold text-ink">{point.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{point.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
