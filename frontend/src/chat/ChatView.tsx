// The chat screen: audience switch, the conversation, and the question box.
import { useEffect, useRef, useState } from "react";
import type { Audience, ChatMessage, ViewerTarget } from "../types";
import { MessageView } from "./MessageView";

const AUDIENCES: { id: Audience; label: string; note: string }[] = [
  { id: "hcp", label: "Healthcare professional", note: "Clinical language, exact figures" },
  { id: "patient", label: "Patient / caregiver", note: "Plain language, Medication Guide first" },
];

/** Example questions for the first loaded label, one per kind of routing. */
function exampleQuestions(brand: string) {
  return [
    { kind: "On-label", text: `What is the recommended dosage of ${brand}?` },
    { kind: "Safety", text: `What are the contraindications and most important warnings for ${brand}?` },
    { kind: "Off-label", text: `Can ${brand} be used to treat migraine in teenagers?` },
    {
      kind: "Adverse event",
      text: `My father is 72 and has had a rash and bad nausea since he started ${brand} two weeks ago.`,
    },
  ];
}

export function ChatView({
  audience,
  onAudience,
  messages,
  busy,
  firstBrand,
  apiKeyMissing,
  onSend,
  onStartOver,
  onUpload,
  onOpen,
  onOpenCase,
}: {
  audience: Audience;
  onAudience: (audience: Audience) => void;
  messages: ChatMessage[];
  busy: boolean;
  firstBrand?: string;
  apiKeyMissing: boolean;
  onSend: (text: string) => void;
  onStartOver: () => void;
  onUpload: () => void;
  onOpen: (target: ViewerTarget) => void;
  onOpenCase: (id: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const submit = (text: string) => {
    onSend(text);
    setDraft("");
  };
  const note = AUDIENCES.find((option) => option.id === audience)?.note;

  return (
    <main className="@container flex min-w-0 flex-1 flex-col">
      <header className="flex min-h-[64px] shrink-0 items-center gap-3 border-b border-line bg-white px-8 py-3">
        <h1 className="mr-2 hidden whitespace-nowrap text-[17px] font-semibold text-ink @2xl:block">Ask a question</h1>
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-[13px]">
          {AUDIENCES.map((option) => (
            <button
              key={option.id}
              onClick={() => onAudience(option.id)}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 transition ${
                audience === option.id ? "bg-white font-medium text-ink shadow-sm" : "text-slate-500 hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className="hidden truncate text-xs text-slate-400 @5xl:inline">{note}</span>
        <button
          onClick={onStartOver}
          className="ml-auto cursor-pointer whitespace-nowrap rounded-lg border border-line px-3 py-1.5 text-[13px] text-slate-600 hover:bg-slate-50"
        >
          New conversation
        </button>
      </header>

      {apiKeyMissing && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-2 text-xs text-red-900">
          <b>The assistant is not connected.</b> Add <code>ANTHROPIC_API_KEY</code> to <code>backend/.env</code> and
          restart the API. Until then questions cannot be answered.
        </div>
      )}

      <div className="scroll-slim flex-1 overflow-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-6 py-6">
          {messages.length === 0 && <Welcome firstBrand={firstBrand} onAsk={submit} onUpload={onUpload} />}
          {messages.map((message, index) => (
            <MessageView
              key={message.id}
              message={message}
              streaming={busy && index === messages.length - 1}
              onOpen={onOpen}
              onOpenCase={onOpenCase}
            />
          ))}
          <div ref={bottom} />
        </div>
      </div>

      <div className="border-t border-line bg-white px-6 pb-3 pt-3">
        <form
          className="mx-auto flex max-w-3xl items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit(draft);
          }}
        >
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit(draft);
              }
            }}
            rows={1}
            placeholder={firstBrand ? "Ask about dosing, warnings, interactions…" : "Upload a label to begin"}
            className="max-h-40 min-h-[44px] flex-1 resize-none rounded-xl border border-line bg-paper px-4 py-2.5 text-[15px] outline-none transition focus:border-accent focus:bg-white"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="h-[44px] cursor-pointer rounded-xl bg-accent px-5 text-sm font-medium text-white transition hover:brightness-110 disabled:cursor-default disabled:opacity-40"
          >
            {busy ? "Working…" : "Ask"}
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-slate-400">
          Demonstration only. Not affiliated with any manufacturer and not medical advice. Answers come only from the
          uploaded labeling.
        </p>
      </div>
    </main>
  );
}

function Welcome({
  firstBrand,
  onAsk,
  onUpload,
}: {
  firstBrand?: string;
  onAsk: (text: string) => void;
  onUpload: () => void;
}) {
  return (
    <div className="pt-10">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Ask about a medicine’s approved labeling</h1>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-slate-600">
        Every answer is drawn from the uploaded prescribing information and cites the exact passage. Questions about
        unapproved uses go to Medical Information, and described side effects are captured for Drug Safety.
      </p>
      {firstBrand ? (
        <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
          {exampleQuestions(firstBrand).map((example) => (
            <button
              key={example.kind}
              onClick={() => onAsk(example.text)}
              className="cursor-pointer rounded-xl border border-line bg-white p-3.5 text-left transition hover:border-accent/50 hover:shadow-sm"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-accent">{example.kind}</div>
              <div className="mt-1 text-sm leading-snug text-slate-700">{example.text}</div>
            </button>
          ))}
        </div>
      ) : (
        <button
          onClick={onUpload}
          className="mt-7 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:brightness-110"
        >
          Upload a prescribing information PDF
        </button>
      )}
    </div>
  );
}
