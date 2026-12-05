// Bring part of the landing page into view and move the keyboard focus there. The address is
// left alone, because the part after "#" decides which screen the app shows.
export function scrollToSection(id: string, focusId = id) {
  const target = document.getElementById(id);
  if (!target) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  (document.getElementById(focusId) ?? target).focus({ preventScroll: true });
}
