// The label library as a table: what is loaded, how much of it, and how well it was read.
import type { DocumentInfo } from "../types";
import { PageHeader } from "../ui/PageHeader";

const HEAD = "whitespace-nowrap px-4 py-2.5 font-semibold";
// Columns that give way when the label viewer is open beside the table.
const WHEN_WIDE = "hidden @2xl:table-cell";
const NUMBER = `${WHEN_WIDE} px-4 py-3 text-right tabular-nums text-slate-700`;

export function LibraryView({
  documents,
  uploading,
  notice,
  onUpload,
  onOpen,
  onRemove,
}: {
  documents: DocumentInfo[];
  uploading: string; // the name of the file being indexed, if any
  notice: string;
  onUpload: () => void;
  onOpen: (document: DocumentInfo) => void;
  onRemove?: (document: DocumentInfo) => void; // only the owner may remove a label
}) {
  const pages = documents.reduce((total, document) => total + document.pages, 0);
  const passages = documents.reduce((total, document) => total + document.chunk_count, 0);
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <PageHeader
        title="Label library"
        description={`${documents.length} labels · ${pages.toLocaleString()} pages · ${passages.toLocaleString()} passages. Every answer is drawn from these and nothing else.`}
      >
        <button
          onClick={onUpload}
          disabled={!!uploading}
          className="cursor-pointer rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-white hover:brightness-110 disabled:cursor-default disabled:opacity-50"
        >
          Upload a label PDF
        </button>
      </PageHeader>

      <div className="scroll-slim @container flex-1 overflow-auto">
        <div className="mx-auto max-w-6xl space-y-4 px-8 py-6">
          {uploading && (
            <div className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm text-slate-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> Reading and indexing {uploading}…
            </div>
          )}
          {notice && <div className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-slate-700">{notice}</div>}
          {documents.length === 0 && !uploading ? (
            <p className="py-10 text-sm text-slate-500">No labels are loaded. Upload a prescribing-information PDF to start asking questions.</p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-line bg-white">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className={HEAD}>Product</th>
                    <th className={`${HEAD} ${WHEN_WIDE} text-right`}>Pages</th>
                    <th className={`${HEAD} ${WHEN_WIDE} text-right`}>Passages</th>
                    <th className={HEAD}>Label revised</th>
                    <th className={`${HEAD} ${WHEN_WIDE}`}>Sections</th>
                    <th className={HEAD} />
                  </tr>
                </thead>
                <tbody>
                  {documents.map((document) => (
                    <tr key={document.id} className="border-b border-line last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">{document.brand}</div>
                        <div className="text-xs text-slate-500">{document.generic || document.filename}</div>
                      </td>
                      <td className={NUMBER}>{document.pages}</td>
                      <td className={NUMBER}>{document.chunk_count}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{document.revised || <span className="text-slate-400">not found</span>}</td>
                      <td className={`${WHEN_WIDE} px-4 py-3 text-slate-700`}>
                        {document.structured ? "Recognised" : <span className="text-amber-700">Not recognised</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button onClick={() => onOpen(document)} className="cursor-pointer font-medium text-accent hover:underline">
                          Open
                        </button>
                        {onRemove && (
                          <button onClick={() => onRemove(document)} className="ml-4 cursor-pointer text-slate-500 hover:text-red-700">
                            Remove
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
