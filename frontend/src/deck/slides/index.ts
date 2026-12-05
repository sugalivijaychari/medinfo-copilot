// The slides, in the order they are shown, each with what the presenter says on it.
import { NOTES } from "../notes";
import { AccessSlide } from "./AccessSlide";
import { ArchitectureSlide } from "./ArchitectureSlide";
import { AwsSlide } from "./AwsSlide";
import { CitationsSlide } from "./CitationsSlide";
import { ClosingSlide } from "./ClosingSlide";
import { IngestionSlide } from "./IngestionSlide";
import { LabelSlide } from "./LabelSlide";
import { LessonsSlide } from "./LessonsSlide";
import { PipelineSlide } from "./PipelineSlide";
import { ProblemSlide } from "./ProblemSlide";
import { QualitySlide } from "./QualitySlide";
import { SearchSlide } from "./SearchSlide";
import { SolutionSlide } from "./SolutionSlide";
import { TitleSlide } from "./TitleSlide";
import { TriageSlide } from "./TriageSlide";

export const SLIDES = [
  { View: TitleSlide, notes: NOTES.title },
  { View: ProblemSlide, notes: NOTES.problem },
  { View: LabelSlide, notes: NOTES.label },
  { View: SolutionSlide, notes: NOTES.behaviours },
  { View: ArchitectureSlide, notes: NOTES.architecture },
  { View: PipelineSlide, notes: NOTES.pipeline },
  { View: IngestionSlide, notes: NOTES.ingestion },
  { View: TriageSlide, notes: NOTES.triage },
  { View: SearchSlide, notes: NOTES.search },
  { View: CitationsSlide, notes: NOTES.citations },
  { View: AccessSlide, notes: NOTES.access },
  { View: AwsSlide, notes: NOTES.aws },
  { View: QualitySlide, notes: NOTES.quality },
  { View: LessonsSlide, notes: NOTES.lessons },
  { View: ClosingSlide, notes: NOTES.closing },
];
