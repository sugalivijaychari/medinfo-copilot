// Slide 13: the practices that keep failures visible, as four figures and the path a
// change takes before visitors see it. The checks are the jobs in .github/workflows/check.yml.
import { Canvas, Icon, Node, Stat, TONES, Wire, Wires } from "../diagram";
import { QUALITY } from "../facts";
import { Slide } from "../Slide";

const PATH_MIDDLE = 292; // the height of the line a change travels along
const CHECKS = [
  "Tests and docstring examples",
  "Interface type-checks and builds",
  "Container builds and starts",
  "Terraform is formatted and valid",
];
const CHECK_STEP = 66;
const FIRST_CHECK_TOP = 166;
const CHECK_HEIGHT = 54;

export function QualitySlide() {
  return (
    <Slide
      section="Engineering"
      title="Built so that a failure is seen, not hidden"
      legend={["code", "people", "outside"]}
      caption="In a medical setting a confident wrong answer is worse than an honest error, so nothing may stand in for a real result."
    >
      <Canvas height={420}>
        <Wires>
          {CHECKS.map((check, index) => {
            const middle = FIRST_CHECK_TOP + index * CHECK_STEP + CHECK_HEIGHT / 2;
            return (
              <g key={check}>
                <Wire points={[[150, PATH_MIDDLE], [180, PATH_MIDDLE], [180, middle], [210, middle]]} />
                <Wire points={[[510, middle], [550, middle], [550, PATH_MIDDLE], [590, PATH_MIDDLE]]} />
              </g>
            );
          })}
          <Wire points={[[740, PATH_MIDDLE], [800, PATH_MIDDLE]]} />
          <Wire points={[[940, PATH_MIDDLE], [1000, PATH_MIDDLE]]} />
        </Wires>
        <Stat at={[0, 0]} size={[264, 124]} value={QUALITY.tests} label="tests, none of which needs a network" />
        <Stat at={[296, 0]} size={[264, 124]} value={QUALITY.goldenQuestions} label="evaluation questions, their facts copied from label text" />
        <Stat at={[592, 0]} size={[264, 124]} value={QUALITY.checksOnAPullRequest} label="automatic checks on every pull request" />
        <Stat at={[888, 0]} size={[264, 124]} value={0} label="stand-in answers: a failure shows an error that says why" />

        <Node at={[0, 250]} size={[150, 84]} tone="outside" title="Pull request" sub="every change" />
        {CHECKS.map((check, index) => (
          <Node key={check} at={[210, FIRST_CHECK_TOP + index * CHECK_STEP]} size={[300, CHECK_HEIGHT]} tone="code">
            <div className="flex items-center gap-2 text-[16px] font-semibold text-ink">
              <Icon name="check" colour={TONES.code.stroke} />
              {check}
            </div>
          </Node>
        ))}
        <Node at={[590, 250]} size={[150, 84]} tone="people" icon="person" title="Review" sub="merged by a person" />
        <Node at={[800, 250]} size={[140, 84]} tone="code" title="Release" sub="one script" />
        <Node at={[1000, 250]} size={[152, 84]} tone="code" title="Live check" sub="page served = page built" />
      </Canvas>
    </Slide>
  );
}
