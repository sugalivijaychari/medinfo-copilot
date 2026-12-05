// What a box in a diagram is, shown by its colour. The same meanings are used on every
// slide, and every box also carries a text label, so colour is never the only cue.
// The three hues were checked for colour-blind separation and contrast on the slide surface.
export type Tone = "code" | "model" | "people" | "store" | "outside" | "plain";

export const TONES: Record<Tone, { stroke: string; fill: string; dashed: boolean; name: string }> = {
  code: { stroke: "#0d9488", fill: "#e6f4f1", dashed: false, name: "Our code" },
  model: { stroke: "#7c3aed", fill: "#f1ebfe", dashed: false, name: "Language model" },
  people: { stroke: "#c2410c", fill: "#fdeee6", dashed: false, name: "People" },
  store: { stroke: "#64748b", fill: "#ffffff", dashed: false, name: "Stored data" },
  outside: { stroke: "#64748b", fill: "transparent", dashed: true, name: "Outside the system" },
  plain: { stroke: "#cbd5e1", fill: "#ffffff", dashed: false, name: "" },
};

export const WIRE_COLOUR = "#64748b";
