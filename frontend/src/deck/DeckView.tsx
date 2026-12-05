// The presentation: one slide at a time on a stage scaled to the screen, with a thin bar
// of controls underneath. It needs no access and calls no API.
import { HOME_ROUTE } from "../route";
import { SLIDES } from "./slides";
import { STAGE, toggleFullScreen, useDeck } from "./useDeck";

const CONTROL =
  "cursor-pointer rounded-md px-2.5 py-1 text-slate-300 transition hover:bg-white/10 hover:text-white " +
  "disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

export function DeckView() {
  const { index, go, scale, frame } = useDeck(SLIDES.length);
  const Current = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="flex h-full flex-col bg-[#0b1622]">
      <div ref={frame} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <div style={{ width: STAGE.width * scale, height: STAGE.height * scale }}>
          <div
            onClick={() => go(index + 1)}
            className={`overflow-hidden shadow-2xl ${isLast ? "" : "cursor-pointer"}`}
            style={{ ...STAGE, transform: `scale(${scale})`, transformOrigin: "top left" }}
          >
            <Current />
          </div>
        </div>
      </div>

      <div className="h-0.5 bg-white/10">
        <div className="h-full bg-accent transition-all" style={{ width: `${((index + 1) / SLIDES.length) * 100}%` }} />
      </div>
      <footer className="flex h-11 shrink-0 items-center gap-1 px-3 text-[13px]">
        <a href={HOME_ROUTE} className={CONTROL}>
          ← Back to the site
        </a>
        <span className="ml-auto hidden text-slate-500 sm:inline">Arrow keys or click to move · F for full screen</span>
        <button className={`${CONTROL} ml-3`} disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous slide">
          ‹
        </button>
        <span className="w-14 text-center tabular-nums text-slate-300">
          {index + 1} / {SLIDES.length}
        </span>
        <button className={CONTROL} disabled={isLast} onClick={() => go(index + 1)} aria-label="Next slide">
          ›
        </button>
        <button className={CONTROL} onClick={toggleFullScreen}>
          Full screen
        </button>
      </footer>
    </div>
  );
}
