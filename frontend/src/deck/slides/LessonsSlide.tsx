// Slide 14: what actually went wrong while building and deploying, each as a chain from
// what broke, to why, to what changed.
import { Canvas, Node, Tag, Wire, Wires } from "../diagram";
import { Slide } from "../Slide";

const ROW_HEIGHT = 86;
const ROW_STEP = 100;
const FIRST_ROW_TOP = 34;
const LESSONS = [
  {
    broke: "Indexing was killed on the 2 GB server",
    why: "Embedding a whole label in one batch needed about 1.3 GB.",
    changed: "Embed 8 passages at a time",
  },
  {
    broke: "AWS refused to create the CDN",
    why: "A new account waits days for manual verification.",
    changed: "Serve from the server first, add the CDN beside it later",
  },
  {
    broke: "Sign-in crashed when an email failed",
    why: "A new account may only email addresses it has verified.",
    changed: "A failed send is a clear message and uses up no attempt",
  },
  {
    broke: "A release left a blank page",
    why: "The copy step skipped a changed file of the same size.",
    changed: "Every release ends by comparing the live page with the build",
  },
];

export function LessonsSlide() {
  return (
    <Slide
      section="What went wrong"
      title="Four failures appeared only on the real server"
      legend={["code"]}
      caption="None of these showed up on a laptop. Each appeared only on the real server or the real account."
    >
      <Canvas height={424}>
        <Wires>
          {LESSONS.map((lesson, row) => {
            const middle = FIRST_ROW_TOP + row * ROW_STEP + ROW_HEIGHT / 2;
            return (
              <g key={lesson.broke}>
                <Wire points={[[330, middle], [400, middle]]} />
                <Wire points={[[750, middle], [820, middle]]} />
              </g>
            );
          })}
        </Wires>
        <Tag at={[165, 10]} strong>
          What broke
        </Tag>
        <Tag at={[575, 10]} strong>
          Why
        </Tag>
        <Tag at={[986, 10]} strong>
          What changed
        </Tag>
        {LESSONS.map((lesson, row) => {
          const top = FIRST_ROW_TOP + row * ROW_STEP;
          return (
            <div key={lesson.broke}>
              <Node at={[0, top]} size={[330, ROW_HEIGHT]} icon="cross" title={lesson.broke} />
              <Node at={[400, top]} size={[350, ROW_HEIGHT]}>
                <div className="text-[16px] leading-snug text-slate-700">{lesson.why}</div>
              </Node>
              <Node at={[820, top]} size={[332, ROW_HEIGHT]} tone="code" icon="check" title={lesson.changed} />
            </div>
          );
        })}
      </Canvas>
    </Slide>
  );
}
