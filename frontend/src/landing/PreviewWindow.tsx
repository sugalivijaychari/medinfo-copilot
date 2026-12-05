// The product as a picture: a browser window holding the chat and the label page it cites.
import { Icon } from "../ui/Icon";
import { PreviewChat } from "./PreviewChat";
import { PreviewLabel } from "./PreviewLabel";

const DESCRIPTION =
  "The product answering a question about the Eliquis dose. Each claim ends in a numbered chip, and beside the " +
  "answer the label is open on page 2 with the cited passage highlighted.";

export function PreviewWindow() {
  return (
    <div role="img" aria-label={DESCRIPTION} className="overflow-hidden rounded-2xl bg-white text-left shadow-2xl shadow-ink/15 ring-1 ring-ink/10">
      <div className="flex items-center gap-3 border-b border-line bg-slate-50 px-4 py-2.5">
        <span className="flex w-12 gap-1.5">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          ))}
        </span>
        <span className="mx-auto flex min-w-0 items-center gap-1.5 rounded-md bg-white px-3 py-1 text-[11px] text-slate-500 ring-1 ring-line">
          <Icon name="lock" size={11} />
          <span className="truncate">{window.location.host}</span>
        </span>
        <span className="w-12" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <PreviewChat />
        <div className="border-t border-line lg:border-l lg:border-t-0">
          <PreviewLabel />
        </div>
      </div>
    </div>
  );
}
