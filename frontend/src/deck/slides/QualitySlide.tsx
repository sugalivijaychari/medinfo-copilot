// Slide 13: the practices that keep failures visible.
import { Card, Slide } from "../parts";

export function QualitySlide() {
  return (
    <Slide
      section="Engineering"
      title="Built so that a failure is seen, not hidden"
      lead="In a medical setting a confident wrong answer is worse than an honest error, so nothing is allowed to stand in for a real result."
    >
      <div className="grid grid-cols-3 gap-4">
        <Card title="No silent fallbacks">
          A missing key, a model refusal or a model that fails to load ends the turn with an error that says why.
          There is no canned answer and no weaker method used quietly.
        </Card>
        <Card title="Tests that need no network">
          33 tests cover parsing, search, routing, access and the chat turn. The two model calls are replaced by a
          scripted stand-in, in tests only.
        </Card>
        <Card title="Checks on every change">
          CI runs the tests, builds the interface, starts the container and validates the Terraform before
          anything is merged.
        </Card>
        <Card title="An evaluation set">
          18 questions, each with the section that should be retrieved, the facts the answer must contain and the
          routing expected. Four rates are measured.
        </Card>
        <Card title="Secrets stay out of the code">
          Keys live in an encrypted parameter store. The database, the labels and the settings file never enter
          version control.
        </Card>
        <Card title="Code written to be read">
          Files under about 200 lines, functions under about 40, named constants instead of bare numbers, changes
          through pull requests.
        </Card>
      </div>
    </Slide>
  );
}
