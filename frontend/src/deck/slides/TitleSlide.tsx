// Slide 1: what the project is, in one sentence.
import { Logo } from "../parts";

const BUILT_WITH = ["Python · FastAPI", "React · TypeScript", "Claude API with citations", "BM25 + embeddings", "AWS · Terraform"];

export function TitleSlide() {
  return (
    <section className="flex h-full w-full flex-col justify-between bg-ink px-16 py-14 text-white">
      <div className="flex items-center gap-3">
        <Logo />
        <span className="text-[20px] font-semibold">MedInfo Copilot</span>
      </div>
      <div>
        <div className="text-[15px] font-semibold uppercase tracking-[0.16em] text-teal-300">Project walkthrough</div>
        <h1 className="mt-4 text-[68px] font-semibold leading-[1.06] tracking-tight">
          Drug label answers
          <br />
          you can trace to the page.
        </h1>
        <p className="mt-6 max-w-[940px] text-[23px] leading-snug text-slate-300">
          A retrieval-augmented assistant that answers only from FDA-approved drug labels, cites the exact passage
          for every claim, and routes the two things a drug company must not answer by chatbot.
        </p>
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
