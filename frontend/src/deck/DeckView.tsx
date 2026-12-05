// The presentation: one slide at a time on a stage scaled to the screen, the speaker notes
// under it when they are switched on, and a thin bar of controls at the bottom. It needs
// no access and calls no API.
import { HOME_ROUTE } from "../route";
import { SLIDES } from "./slides";
import { STAGE, toggleFullScreen, useDeck } from "./useDeck";

const CONTROL =
  "cursor-pointer rounded-md px-2.5 py-1 text-slate-300 transition hover:bg-white/10 hover:text-white " +
  "disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

export function DeckView() {
  const { index, go, scale, frame, notesShown, toggleNotes } = useDeck(SLIDES.length);
  const { View, notes } = SLIDES[index];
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
            <View />
          </div>
        </div>
      </div>

      {notesShown && (
        <aside className="scroll-slim max-h-[30vh] shrink-0 overflow-y-auto border-t border-white/10 bg-ink px-6 py-4">
          <div className="mx-auto max-w-4xl">
            <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-300">
              Speaker notes · slide {index + 1}
            </div>
            <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-slate-200">
              {notes.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
        </aside>
      )}

      <div className="h-0.5 bg-white/10">
        <div className="h-full bg-accent transition-all" style={{ width: `${((index + 1) / SLIDES.length) * 100}%` }} />
      </div>
      <footer className="flex h-11 shrink-0 items-center gap-1 px-3 text-[13px]">
        <a href={HOME_ROUTE} className={CONTROL}>
          ← Back to the site
        </a>
        <span className="ml-auto hidden text-slate-500 md:inline">Arrow keys or click to move · N for notes · F for full screen</span>
        <button className={`${CONTROL} ml-3`} disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous slide">
          ‹
        </button>
        <span className="w-14 text-center tabular-nums text-slate-300">
          {index + 1} / {SLIDES.length}
        </span>
        <button className={CONTROL} disabled={isLast} onClick={() => go(index + 1)} aria-label="Next slide">
          ›
        </button>
        <button className={`${CONTROL} ${notesShown ? "bg-white/10 text-white" : ""}`} onClick={toggleNotes} aria-pressed={notesShown}>
          Notes
        </button>
        <button className={CONTROL} onClick={toggleFullScreen}>
          Full screen
        </button>
      </footer>
    </div>
  );
}
