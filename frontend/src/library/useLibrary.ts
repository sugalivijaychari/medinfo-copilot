// The label library and API status: loading them, uploading a label, removing one.
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { DocumentInfo, Health, UploadStep } from "../types";

const MILLISECONDS_BETWEEN_RETRIES = 3000; // while the API is still starting

export function useLibrary() {
  const [health, setHealth] = useState<Health | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [newCases, setNewCases] = useState(0);
  const [uploading, setUploading] = useState("");
  const [step, setStep] = useState<UploadStep | null>(null); // null until the server reports one
  const [notice, setNotice] = useState("");
  const retry = useRef<number>();

  const refresh = useCallback(async () => {
    window.clearTimeout(retry.current);
    try {
      const [status, labels, cases] = await Promise.all([api.health(), api.documents(), api.cases()]);
      setHealth(status);
      setDocuments(labels);
      setNewCases(cases.filter((record) => record.status === "new").length);
      setUnreachable(false);
    } catch {
      setUnreachable(true);
      retry.current = window.setTimeout(refresh, MILLISECONDS_BETWEEN_RETRIES);
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => window.clearTimeout(retry.current);
  }, [refresh]);

  const upload = async (files: FileList | null) => {
    setNotice("");
    for (const file of Array.from(files ?? [])) {
      setUploading(file.name);
      setStep(null);
      try {
        const label = await api.upload(file, setStep);
        setNotice(`Indexed ${label.brand}: ${label.pages} pages, ${label.chunk_count} passages.`);
      } catch (error) {
        setNotice(`${file.name}: ${(error as Error).message}`);
      }
    }
    setUploading("");
    setStep(null);
    refresh();
  };

  const remove = async (document: DocumentInfo) => {
    await api.remove(document.id).catch((error: Error) => setNotice(error.message));
    refresh();
  };

  return { health, unreachable, documents, newCases, uploading, step, notice, refresh, upload, remove };
}
