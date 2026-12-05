// Slide 1: what the project is, in one sentence and one picture.
import { arrowHead, lineEndFor, roundedPath, type Point } from "../diagram/geometry";
import { Logo } from "../Logo";

const BUILT_WITH = ["Python · FastAPI", "React · TypeScript", "Claude API with citations", "BM25 + embeddings", "AWS · Terraform"];
// The answer and the page are drawn as bars: what they say is not the point of this slide.
const ANSWER_LINES = ["100%", "92%"];
const PAGE_LINES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const CITED_LINES = [3, 4]; // the lines of the page that the numbered chip points at
const FROM_CHIP_TO_PAGE: Point[] = [[203, 118], [203, 229], [262, 229]];
const TEAL = "#5eead4";

export function TitleSlide() {
  const tip = FROM_CHIP_TO_PAGE[FROM_CHIP_TO_PAGE.length - 1];
  const beforeTip = FROM_CHIP_TO_PAGE[FROM_CHIP_TO_PAGE.length - 2];
  return (
    <section className="relative flex h-full w-full flex-col justify-between bg-ink px-16 py-14 text-white">
      <div className="flex items-center gap-3">
        <Logo />
        <span className="text-[20px] font-semibold">MedInfo Copilot</span>
      </div>

      <div className="max-w-[660px]">
        <div className="text-[15px] font-semibold uppercase tracking-[0.16em] text-teal-300">Project walkthrough</div>
        <h1 className="mt-4 text-[54px] font-semibold leading-[1.08] tracking-tight">
          Drug label answers
          <br />
          you can trace to the page.
        </h1>
        <p className="mt-6 text-[21px] leading-snug text-slate-300">
          An assistant that answers only from FDA-approved drug labels, cites the exact passage for every claim,
          and hands the questions it must not answer to people.
        </p>
      </div>

      {/* The idea as a picture: a numbered chip in the answer points at lines on a page of the label. */}
      <div className="absolute right-16 top-[168px] h-[400px] w-[440px]">
        <div className="absolute left-0 top-0 w-[290px] rounded-2xl border border-white/15 bg-white/[0.06] p-5">
          <div className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">The answer</div>
          <div className="mt-3 space-y-3">
            {ANSWER_LINES.map((width) => (
              <div key={width} className="h-2.5 rounded-full bg-white/25" style={{ width }} />
            ))}
            <div className="flex items-center gap-2.5">
              <div className="h-2.5 w-[60%] rounded-full bg-white/25" />
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-300 text-[13px] font-bold text-ink">1</span>
            </div>
          </div>
        </div>
        <svg className="absolute inset-0 h-full w-full overflow-visible">
          <path d={roundedPath([...FROM_CHIP_TO_PAGE.slice(0, -1), lineEndFor(beforeTip, tip)])} fill="none" stroke={TEAL} strokeWidth={2} strokeLinecap="round" />
          <polygon points={arrowHead(beforeTip, tip)} fill={TEAL} />
        </svg>
        <div className="absolute left-[262px] top-[140px] h-[236px] w-[178px] rounded-lg bg-white px-4 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Label · page 2</div>
          <div className="space-y-[10px]">
            {PAGE_LINES.map((line) => (
              <div key={line} className={`h-2 rounded-full ${CITED_LINES.includes(line) ? "bg-teal-500" : "bg-slate-200"}`} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div className="flex flex-wrap gap-2">
          {BUILT_WITH.map((item) => (
            <span key={item} className="rounded-full border border-white/20 px-3.5 py-1.5 text-[15px] text-slate-200">
              {item}
            </span>
          ))}
        </div>
        <div className="text-[16px] text-slate-400">Built by Vijay Sugali</div>
      </div>
    </section>
  );
}
