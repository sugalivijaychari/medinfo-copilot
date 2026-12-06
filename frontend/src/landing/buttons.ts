// How the landing page's buttons look, by the surface they sit on. One primary action per
// surface: the bright one; everything else is quieter.
const BASE =
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 " +
  "text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2";

export const BUTTON = {
  primaryOnDark: `${BASE} bg-teal-400 text-ink hover:bg-teal-300 focus-visible:outline-teal-300`,
  secondaryOnDark: `${BASE} bg-white/5 text-white ring-1 ring-white/20 hover:bg-white/10 focus-visible:outline-teal-300`,
  quietOnDark: `${BASE} text-slate-200 hover:bg-white/5 hover:text-white focus-visible:outline-teal-300`,
  primary: `${BASE} bg-accent text-white hover:brightness-110 focus-visible:outline-accent`,
  secondary: `${BASE} bg-white text-ink ring-1 ring-line hover:text-accent hover:ring-accent/40 focus-visible:outline-accent`,
};
