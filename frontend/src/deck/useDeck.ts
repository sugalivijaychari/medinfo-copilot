// Which slide is showing, moved by the keyboard and remembered in the address, whether the
// speaker notes are open, and how much the fixed-size stage must shrink or grow to fit the
// space it has.
import { useCallback, useEffect, useRef, useState } from "react";
import { DECK_ROUTE } from "../route";

export const STAGE = { width: 1280, height: 720 };
const NEXT_KEYS = ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"];
const PREVIOUS_KEYS = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"];

/** The slide named in an address such as "#/deck/4", counted from zero. */
function slideInAddress(count: number): number {
  const number = Number(window.location.hash.slice(DECK_ROUTE.length + 1));
  return Number.isInteger(number) && number >= 1 && number <= count ? number - 1 : 0;
}

export function toggleFullScreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}

export function useDeck(count: number) {
  const [index, setIndex] = useState(() => slideInAddress(count));
  const [scale, setScale] = useState(1);
  const [notesShown, setNotesShown] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const toggleNotes = useCallback(() => setNotesShown((shown) => !shown), []);

  const go = useCallback(
    (target: number) => setIndex(Math.min(count - 1, Math.max(0, target))),
    [count],
  );

  // Keep the address in step without adding a history entry per slide, so the browser's
  // Back button leaves the presentation instead of stepping through it.
  useEffect(() => {
    window.history.replaceState(null, "", `${DECK_ROUTE}/${index + 1}`);
  }, [index]);

  // A link or an edited address that names another slide moves there.
  useEffect(() => {
    const follow = () => setIndex(slideInAddress(count));
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [count]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (NEXT_KEYS.includes(event.key)) setIndex((current) => Math.min(count - 1, current + 1));
      else if (PREVIOUS_KEYS.includes(event.key)) setIndex((current) => Math.max(0, current - 1));
      else if (event.key === "Home") setIndex(0);
      else if (event.key === "End") setIndex(count - 1);
      else if (event.key.toLowerCase() === "f") toggleFullScreen();
      else if (event.key.toLowerCase() === "n") setNotesShown((shown) => !shown);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count]);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const fit = () =>
      setScale(Math.min(element.clientWidth / STAGE.width, element.clientHeight / STAGE.height));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { index, go, scale, frame, notesShown, toggleNotes };
}
