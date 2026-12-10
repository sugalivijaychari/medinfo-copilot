// Slide 5: the parts of the system and how a request moves between them.
import { Canvas, Node, Tag, Wire, Wires, Zone } from "../diagram";
import { LIBRARY } from "../facts";
import { Slide } from "../Slide";

export function ArchitectureSlide() {
  return (
    <Slide
      section="System overview"
      title="One API process sits between the browser and the model"
      legend={["code", "model", "store", "outside"]}
      caption="Retrieval-augmented generation: search our own documents first, then let the model write only from what was found."
    >
      <Canvas height={440}>
        <Zone at={[330, 0]} size={[480, 440]} label="One Python process · FastAPI" />
        <Wires>
          <Wire points={[[200, 170], [265, 170], [265, 77], [356, 77]]} />
          <Wire points={[[570, 110], [570, 146]]} />
          <Wire points={[[356, 215], [200, 215]]} />
          <Wire points={[[784, 180], [910, 180]]} />
          <Wire points={[[910, 218], [784, 218]]} />
          <Wire points={[[458, 250], [458, 290]]} />
          <Wire points={[[682, 250], [682, 290]]} />
        </Wires>
        <Node at={[0, 120]} size={[200, 170]} tone="outside" icon="browser" title="Browser" sub="React + TypeScript: chat, PDF viewer, case queue, audit trail" />
        <Tag at={[265, 118]}>POST /api/chat</Tag>
        <Tag at={[272, 234]}>live events (SSE)</Tag>

        <Node at={[356, 44]} size={[428, 66]} tone="code" icon="lock" title="Access check" sub="session cookie and question limit, on every route" />
        <Node at={[356, 146]} size={[428, 104]} tone="code" icon="code" title="The five-step pipeline" sub="screen → route → retrieve → answer → record" />
        <Node at={[356, 290]} size={[204, 124]} tone="store" icon="search" title="Search index" sub={`in memory: keyword index and ${LIBRARY.passages} vectors`} />
        <Node at={[580, 290]} size={[204, 124]} tone="store" icon="database" title="Database" sub="labels, passages, cases, audit trail, access: SQLite locally, Aurora DSQL on AWS" />

        <Tag at={[858, 163]}>prompts</Tag>
        <Tag at={[858, 236]}>cited text</Tag>
        <Node at={[910, 146]} size={[242, 104]} tone="model" icon="model" title="Claude API" sub="two calls per question, over HTTPS" />
      </Canvas>
    </Slide>
  );
}
