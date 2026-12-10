// The shapes the API sends and the chat keeps.
export type Audience = "hcp" | "patient";

export interface Health {
  api_key_configured: boolean;
  model: string;
  retriever: "hybrid" | "bm25";
  embedding_model: string | null;
  documents: number;
  chunks: number;
}

export interface DocumentInfo {
  id: string;
  brand: string;
  generic: string;
  filename: string;
  pages: number;
  chunk_count: number;
  revised: string;
  structured: boolean;
  has_indications: boolean;
  uploaded_at: string;
}

// How far the server has got with a label being added. `done` and `total` count passages while embedding.
/** Where to send a label's file, from POST /api/documents/uploads. */
export interface UploadTarget {
  upload_id: string;
  url: string;
  fields: Record<string, string>;
}

export interface UploadStep {
  stage: "reading" | "embedding" | "indexing";
  done: number | null;
  total: number | null;
}

export interface Source {
  n: number;
  chunk_id: number;
  doc_id: string;
  brand: string;
  generic: string;
  section_no: string;
  section_title: string;
  page: number;
  snippet: string;
  score: number;
  bm25_rank: number | null;
  dense_rank: number | null;
}

export interface Citation {
  index: number;
  n: number;
  chunk_id: number;
  doc_id: string;
  page: number;
  rects: number[][];
  cited_text: string;
}

export interface AdverseEvent {
  detected: boolean;
  suspect_product: string;
  event_description: string;
  event_terms: string[];
  patient_identifiable: boolean;
  patient_details: string;
  reporter_type: string;
  reporter_identifiable: boolean;
  seriousness: "serious" | "non_serious" | "unknown";
  seriousness_criteria: string[];
  onset: string;
  outcome: string;
}

export interface Triage {
  intent: "label_question" | "off_label" | "out_of_scope" | "chitchat";
  products: string[];
  search_query: string;
  off_label_reason: string;
  adverse_event: AdverseEvent;
  product_quality_complaint: boolean;
  emergency: boolean;
  rationale: string;
  engine?: string;
  timing_ms?: number;
}

export interface CaseRecord {
  id: string;
  kind: "adverse_event" | "mi_request" | "product_complaint";
  status: "new" | "in_review" | "submitted" | "closed";
  created_at: string;
  updated_at: string;
  product: string;
  audience: string;
  conversation_id: string;
  source_text: string;
  reviewer_notes: string;
  payload: Partial<AdverseEvent> & {
    criteria?: Record<string, boolean>;
    valid_case?: boolean;
    missing?: string[];
    emergency?: boolean;
    label_mentions?: { term: string; sections: string[] }[];
    reporting_note?: string;
    question?: string;
    reason?: string;
    description?: string;
  };
}

export interface DoneInfo {
  audit_id: number;
  model: string;
  stop_reason: string;
  latency_ms: number;
  timings: Record<string, number>;
  input_tokens: number;
  output_tokens: number;
  cited_sources: number[];
}

export interface Segment {
  index: number;
  text: string;
  citations: Citation[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string; // user text, or the plain answer text for history
  segments: Segment[];
  stage: "triage" | "retrieval" | "generation" | "done";
  triage?: Triage;
  cases: CaseRecord[];
  sources: Source[];
  retriever?: string;
  retrievalMs?: number;
  done?: DoneInfo;
  error?: string;
}

export interface AuditRow {
  id: number;
  ts: string;
  audience: string;
  question: string;
  triage: Triage | null; // null when the turn failed before triage finished
  retrieved: { chunk_id: number; brand: string; section_no: string; page: number; score: number }[];
  answer: string;
  citations: { n: number; page: number; cited_text: string }[];
  case_ids: string[];
  model: string;
  stop_reason: string;
  latency_ms: number;
  input_tokens: number;
  output_tokens: number;
}

export type Outcome = Triage["intent"] | "failed";

export interface QueueCount {
  kind: CaseRecord["kind"];
  new: number;
  in_review: number;
  submitted: number;
  closed: number;
}

// The counts behind the overview screen, from GET /api/overview.
export interface Overview {
  scope: "everyone" | "own";
  activity: {
    turns: number;
    first_turn_at: string | null;
    last_turn_at: string | null;
    outcomes: { outcome: Outcome; turns: number }[];
    answered_with_citations: number;
    median_seconds: number | null;
    input_tokens: number;
    output_tokens: number;
  };
  queue: QueueCount[];
  library: { labels: number; pages: number; passages: number };
}

export interface Highlight {
  page: number;
  width: number;
  height: number;
  rects: number[][];
  approximate?: boolean;
  partial?: boolean;
}

export type StreamEvent =
  | { event: "status"; data: { stage: ChatMessage["stage"] } }
  | { event: "triage"; data: Triage }
  | { event: "case"; data: CaseRecord }
  | { event: "sources"; data: { sources: Source[]; retriever: string; timing_ms: number } }
  | { event: "block"; data: { index: number } }
  | { event: "text"; data: { index: number; text: string } }
  | { event: "citation"; data: Citation }
  | { event: "done"; data: DoneInfo }
  | { event: "error"; data: { message: string } };

// What the label viewer should show.
export interface ViewerTarget {
  docId: string;
  page: number;
  title: string;
  subtitle: string;
  quote?: string;
  chunkId?: number;
  blockRects?: number[][];
}

// Where this browser stands in the access flow. "none" means nobody has asked from it yet.
export interface AccessState {
  status: "none" | "unverified" | "pending" | "approved" | "declined" | "expired";
  first_name?: string;
  email?: string;
  is_owner?: boolean;
  access_expires_at?: string | null;
  questions_left?: number | null; // null for the owner, who has no limit
}

export interface AccessForm {
  first_name: string;
  last_name: string;
  email: string;
  company: string;
}
