// The product itself, for a visitor whose access is open: the sidebar, one screen, and the label viewer.
import { useRef, useState } from "react";
import { AuditView } from "./audit/AuditView";
import { CasesView } from "./cases/CasesView";
import { ChatView } from "./chat/ChatView";
import { useChat } from "./chat/useChat";
import { LibraryView } from "./library/LibraryView";
import { PdfPanel } from "./library/PdfPanel";
import { useLibrary } from "./library/useLibrary";
import { OverviewView } from "./overview/OverviewView";
import { Sidebar, type View } from "./shell/Sidebar";
import type { AccessState, Audience, DocumentInfo, ViewerTarget } from "./types";

// The screens a label can be read beside.
const SCREENS_WITH_THE_VIEWER: View[] = ["chat", "library"];

export function Workspace({
  visitor,
  onActivity,
  onSignOut,
}: {
  visitor: AccessState;
  onActivity: () => void; // a question was asked, so the questions left have changed
  onSignOut: () => void;
}) {
  const [view, setView] = useState<View>("overview");
  const [audience, setAudience] = useState<Audience>("hcp");
  const [viewer, setViewer] = useState<ViewerTarget | null>(null);
  const [focusedCase, setFocusedCase] = useState<string | null>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const library = useLibrary();
  const chat = useChat(audience, () => {
    library.refresh();
    onActivity();
  });

  const openLabel = (document: DocumentInfo) =>
    setViewer({
      docId: document.id,
      page: 1,
      title: `${document.brand}${document.generic ? ` (${document.generic})` : ""}`,
      subtitle: "Approved labeling",
    });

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
        labels={library.documents.length}
        visitor={visitor}
        health={library.health}
        unreachable={library.unreachable}
        onSignOut={onSignOut}
      />
      {view === "overview" && (
        <OverviewView
          health={library.health}
          onAsk={() => setView("chat")}
          onOpenQueue={() => setView("cases")}
          onOpenAudit={() => setView("audit")}
        />
      )}
      {view === "cases" && <CasesView focusId={focusedCase} onChanged={library.refresh} />}
      {view === "audit" && <AuditView />}
      {view === "library" && (
        <LibraryView
          documents={library.documents}
          uploading={library.uploading}
          step={library.step}
          notice={library.notice}
          onUpload={pickFiles}
          onOpen={openLabel}
          onRemove={visitor.is_owner ? removeLabel : undefined}
        />
      )}
      {view === "chat" && (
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
      )}
      {viewer && SCREENS_WITH_THE_VIEWER.includes(view) && <PdfPanel target={viewer} onClose={() => setViewer(null)} />}
    </div>
  );
}
