// The product itself, for a visitor whose access is open: the screens and the label viewer.
import { useRef, useState } from "react";
import { AuditView } from "./audit/AuditView";
import { CasesView } from "./cases/CasesView";
import { ChatView } from "./chat/ChatView";
import { useChat } from "./chat/useChat";
import { PdfPanel } from "./library/PdfPanel";
import { Sidebar, type View } from "./library/Sidebar";
import { useLibrary } from "./library/useLibrary";
import type { AccessState, Audience, DocumentInfo, ViewerTarget } from "./types";

export function Workspace({
  visitor,
  onActivity,
  onSignOut,
}: {
  visitor: AccessState;
  onActivity: () => void; // a question was asked, so the questions left have changed
  onSignOut: () => void;
}) {
  const [view, setView] = useState<View>("chat");
  const [audience, setAudience] = useState<Audience>("hcp");
  const [viewer, setViewer] = useState<ViewerTarget | null>(null);
  const [focusedCase, setFocusedCase] = useState<string | null>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const library = useLibrary();
  const chat = useChat(audience, () => {
    library.refresh();
    onActivity();
  });

  const openLabel = (document: DocumentInfo) => {
    setView("chat");
    setViewer({
      docId: document.id,
      page: 1,
      title: `${document.brand}${document.generic ? ` (${document.generic})` : ""}`,
      subtitle: "Approved labeling",
    });
  };

  const removeLabel = (document: DocumentInfo) => {
    if (!window.confirm(`Remove the ${document.brand} label from the library?`)) return;
    if (viewer?.docId === document.id) setViewer(null);
    library.remove(document);
  };

  const pickFiles = () => filePicker.current?.click();

  return (
    <div className="flex h-full">
      <input
        ref={filePicker}
        type="file"
        accept="application/pdf"
        multiple
        hidden
        onChange={(event) => {
          library.upload(event.target.files);
          event.target.value = "";
        }}
      />
      <Sidebar
        view={view}
        onView={setView}
        newCases={library.newCases}
        documents={library.documents}
        health={library.health}
        unreachable={library.unreachable}
        uploading={library.uploading}
        notice={library.notice}
        onUpload={pickFiles}
        onOpen={openLabel}
        onRemove={removeLabel}
        visitor={visitor}
        onSignOut={onSignOut}
      />
      {view === "cases" && <CasesView focusId={focusedCase} onChanged={library.refresh} />}
      {view === "audit" && <AuditView />}
      {view === "chat" && (
        <>
          <ChatView
            audience={audience}
            onAudience={setAudience}
            messages={chat.messages}
            busy={chat.busy}
            firstBrand={library.documents[0]?.brand}
            apiKeyMissing={library.health !== null && !library.health.api_key_configured}
            onSend={chat.send}
            onStartOver={() => {
              chat.startOver();
              setViewer(null);
            }}
            onUpload={pickFiles}
            onOpen={setViewer}
            onOpenCase={(id) => {
              setFocusedCase(id);
              setView("cases");
            }}
          />
          {viewer && <PdfPanel target={viewer} onClose={() => setViewer(null)} />}
        </>
      )}
    </div>
  );
}
