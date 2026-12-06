// The parts of the landing page that the header and the footer link to, in page order.
export const SECTIONS = [
  { id: "product", name: "Product", inHeader: false },
  { id: "how-it-works", name: "How it works", inHeader: true },
  { id: "safety", name: "Safety", inHeader: true },
  { id: "features", name: "Features", inHeader: true },
  { id: "api", name: "API", inHeader: false },
  { id: "faq", name: "FAQ", inHeader: true },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

// The access card, and its first field, which every "Request access" button brings into view.
export const ACCESS_CARD = "request-access";
export const FIRST_FIELD = "access-first-field";
