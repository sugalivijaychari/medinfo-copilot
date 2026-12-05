// The review queue: the cases on the left, the one being reviewed on the right.
import { useEffect, useState } from "react";
import { api } from "../api";
import type { CaseRecord } from "../types";
import { PageHeader } from "../ui/PageHeader";
import { CaseDetail } from "./CaseDetail";
import { CaseList } from "./CaseList";

export function CasesView({ focusId, onChanged }: { focusId: string | null; onChanged: () => void }) {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [selected, setSelected] = useState<string | null>(focusId);
  const [error, setError] = useState("");

  const load = () =>
    api
      .cases()
      .then((rows) => {
        setCases(rows);
        setSelected((current) => current ?? rows[0]?.id ?? null);
      })
      .catch((failure: Error) => setError(failure.message));

  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (focusId) setSelected(focusId);
  }, [focusId]);

  const current = cases.find((record) => record.id === selected) ?? null;

  const update = async (patch: { status?: CaseRecord["status"]; reviewer_notes?: string }) => {
    if (!current) return;
    try {
      await api.updateCase(current.id, patch);
      await load();
      onChanged();
    } catch (failure) {
      setError((failure as Error).message);
    }
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <PageHeader
        title="Review queue"
        description="Adverse events, off-label questions and complaints that code routed to a person. Nothing leaves without a reviewer."
      />
      {error && <div className="border-b border-red-200 bg-red-50 px-8 py-2 text-xs text-red-900">{error}</div>}
      <div className="flex min-h-0 flex-1">
        <CaseList cases={cases} selected={selected} onSelect={setSelected} />
        <div className="scroll-slim min-w-0 flex-1 overflow-auto">
          {current ? (
            <CaseDetail record={current} onUpdate={update} />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">Select a case</div>
          )}
        </div>
      </div>
    </main>
  );
}
