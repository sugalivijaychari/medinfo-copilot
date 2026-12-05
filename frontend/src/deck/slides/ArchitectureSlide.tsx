// Slide 5: the parts of the system and how a request moves between them.
import { LIBRARY } from "../facts";
import { Box, Points, Slide } from "../parts";

export function ArchitectureSlide() {
  return (
    <Slide section="System overview" title="The parts, and how a request moves through them">
      <div className="grid grid-cols-[1.25fr_1fr] gap-8">
        <div className="space-y-3.5">
          <Box name="Browser: React + TypeScript single-page app" detail="Chat, label viewer (PDF.js), case queue, audit trail" />
          <div className="pl-6 text-[16px] text-slate-500">↓ POST /api/chat · ↑ server-sent events, one per pipeline step and per text fragment</div>
          <Box name="API: Python, FastAPI, one process" detail="Access checks, the five-step pipeline, label ingestion" tone="accent" />
          <div className="grid grid-cols-3 gap-3 pt-1">
            <Box name="SQLite" detail="Labels, passages, embeddings, cases, audit, access requests" />
            <Box name="Search index" detail="In memory: BM25 and a matrix of 384-number vectors" />
            <Box name="Claude API" detail="Two calls per question, over HTTPS" tone="outside" />
          </div>
        </div>
        <div>
          <Points
            size={20}
            items={[
              <>The pattern is <b>retrieval-augmented generation</b>: search your own documents first, then let the model write only from what was found.</>,
              <>One process and one file database are deliberate. {LIBRARY.passages} passages fit in memory, and every moving part removed is one less thing to explain or break.</>,
              <>The embedding model runs locally on the CPU, so search needs no external service.</>,
              <>Server-sent events let the page show each step as it happens and the answer word by word.</>,
            ]}
          />
        </div>
      </div>
    </Slide>
  );
}
