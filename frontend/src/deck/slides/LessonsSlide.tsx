// Slide 14: what actually went wrong while building and deploying, and what changed.
import { Slide } from "../parts";

const LESSONS = [
  [
    "The 2 GB server was killed for memory while indexing",
    "Embedding a whole label in one batch needed about 1.3 GB. Now 8 passages go through the model at a time. The crash was reproduced locally under a 1 GB limit before the fix was released.",
  ],
  [
    "A new AWS account is refused a CDN",
    "CloudFront needs manual verification that takes days. Added a mode where the server answers directly with its own certificate, switchable back with one setting.",
  ],
  [
    "Sending email failed and the sign-in crashed",
    "A new account may only email verified addresses. A failed send is now a clear message, uses up no attempt, and never leaves a visitor waiting for an owner who was not told.",
  ],
  [
    "The shell rewrote arguments on Windows",
    "Git Bash turns an argument starting with “/” into a Windows path, which would have stored a secret under the wrong name. The scripts switch that off.",
  ],
];

export function LessonsSlide() {
  return (
    <Slide
      section="What went wrong"
      title="Four things that broke, and what changed"
      lead="None of these showed up on a laptop. Each appeared only on the real server or the real account."
    >
      <div className="space-y-3">
        {LESSONS.map(([problem, change]) => (
          <div key={problem} className="grid grid-cols-[360px_1fr] items-center gap-5 rounded-2xl border border-line bg-white px-6 py-4">
            <div className="text-[20px] font-semibold leading-snug text-ink">{problem}</div>
            <div className="text-[17.5px] leading-snug text-slate-600">{change}</div>
          </div>
        ))}
      </div>
    </Slide>
  );
}
