// The question and answer the landing page shows the product with. Every drug fact in it is
// copied word for word from the ELIQUIS label (revised 08/2026), section 2.1, page 2: the
// passage that slide 10 of the presentation quotes, whose characters 194 to 447 are the quote
// below. Check it against the current label before changing a word.
export const EXAMPLE = {
  question: "When should the Eliquis dose be reduced to 2.5 mg twice daily?",
  brand: "ELIQUIS",
  generic: "apixaban",
  page: 2,
  pages: 26,
  sectionNumber: "2.1",
  section: "§2.1 Dosage and Administration › Recommended Dose in Adult Patients",
  // The answer, one cited sentence at a time.
  usual: "In nonvalvular atrial fibrillation, the recommended dose for most patients is 5 mg taken orally twice daily.",
  reduced: "The recommended dose is 2.5 mg twice daily in patients with at least two of the following characteristics:",
  characteristics: [
    "age greater than or equal to 80 years",
    "body weight less than or equal to 60 kg",
    "serum creatinine greater than or equal to 1.5 mg/dL",
  ],
  quote:
    "The recommended dose of ELIQUIS is 2.5 mg twice daily in patients with at least two of the following " +
    "characteristics: • age greater than or equal to 80 years • body weight less than or equal to 60 kg " +
    "• serum creatinine greater than or equal to 1.5 mg/dL",
};
