// The label viewer: one PDF page with the cited passage highlighted.
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { api } from "../api";
import type { Highlight, ViewerTarget } from "../types";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export function PdfPanel({ target, onClose }: { target: ViewerTarget; onClose: () => void }) {
  const [page, setPage] = useState(target.page);
  const [numPages, setNumPages] = useState(0);
  const [width, setWidth] = useState(0);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [failed, setFailed] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  // A new citation on the same or another label: jump to its page.
  useEffect(() => {
    setPage(target.page);
    setFailed("");
  }, [target]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(320, Math.floor(el.clientWidth - 32)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Ask the backend where the quoted passage sits on the cited page.
  useEffect(() => {
    setHighlight(null);
    if (!target.quote || page !== target.page) return;
    let live = true;
    api
      .highlight(target.docId, page, target.quote, target.chunkId)
      .then((h) => live && setHighlight(h))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [target, page]);

  const scale = highlight && width ? width / highlight.width : 1;

  const scrollToHighlight = () => {
    const all = [...(highlight?.rects ?? []), ...(highlight ? (target.blockRects ?? []) : [])];
    if (!all.length || !scroller.current) return;
    const top = Math.min(...all.map((r) => r[1])) * scale;
    scroller.current.scrollTo({ top: Math.max(0, top - 90), behavior: "smooth" });
  };
  useEffect(scrollToHighlight, [highlight, width]); // eslint-disable-line react-hooks/exhaustive-deps

  const nav = "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 disabled:cursor-default disabled:opacity-30";

  return (
    <aside className="flex h-full w-[46%] min-w-[380px] max-w-[760px] shrink-0 flex-col border-l border-line bg-white">
      <header className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-ink">{target.title}</div>
          <div className="truncate text-xs text-slate-500">{target.subtitle || "Approved labeling"}</div>
        </div>
        <div className="flex items-center gap-0.5 text-xs text-slate-600">
          <button className={nav} disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">‹</button>
          <span className="px-1 tabular-nums">
            {page} / {numPages || "…"}
          </span>
          <button className={nav} disabled={!numPages || page >= numPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">›</button>
        </div>
        <button className={nav} onClick={onClose} aria-label="Close viewer">✕</button>
      </header>

      {target.quote && (
        <div className="border-b border-line bg-amber-50/70 px-4 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">Cited passage · page {target.page}</span>
            {page !== target.page && (
              <button onClick={() => setPage(target.page)} className="cursor-pointer text-xs text-amber-800 underline">
                Back to cited page
              </button>
            )}
          </div>
          <p className="mt-1 line-clamp-4 text-[13px] leading-snug text-slate-800">“{target.quote.trim()}”</p>
        </div>
      )}

      <div ref={scroller} className="scroll-slim flex-1 overflow-auto bg-slate-100 p-4">
        {failed ? (
          <div className="rounded-lg bg-white p-4 text-sm text-red-700">{failed}</div>
        ) : (
          <Document
            file={`/api/documents/${target.docId}/file`}
            onLoadSuccess={(d) => setNumPages(d.numPages)}
            onLoadError={(e) => setFailed(`Could not open the PDF: ${e.message}`)}
            loading={<div className="p-6 text-sm text-slate-500">Opening label…</div>}
          >
            {width > 0 && (
              <div className="relative mx-auto shadow-sm" style={{ width }}>
                <Page pageNumber={page} width={width} renderTextLayer={false} renderAnnotationLayer={false} />
                {highlight &&
                  page === highlight.page &&
                  (highlight.partial || !highlight.rects.length) &&
                  target.blockRects?.map((r, i) => (
                    <div
                      key={`b${i}`}
                      className="hl-rect pointer-events-none absolute rounded-[3px] mix-blend-multiply"
                      style={{
                        left: r[0] * scale - 3,
                        top: r[1] * scale - 2,
                        width: (r[2] - r[0]) * scale + 6,
                        height: (r[3] - r[1]) * scale + 4,
                        background: "rgba(253, 224, 71, 0.28)",
                      }}
                    />
                  ))}
                {highlight &&
                  page === highlight.page &&
                  highlight.rects.map((r, i) => (
                    <div
                      key={i}
                      className="hl-rect pointer-events-none absolute rounded-[2px] mix-blend-multiply"
                      style={{
                        left: r[0] * scale - 2,
                        top: r[1] * scale - 1,
                        width: (r[2] - r[0]) * scale + 4,
                        height: (r[3] - r[1]) * scale + 2,
                        background: highlight.approximate ? "rgba(253, 224, 71, 0.30)" : "rgba(250, 204, 21, 0.50)",
                      }}
                    />
                  ))}
              </div>
            )}
          </Document>
        )}
      </div>
    </aside>
  );
}
