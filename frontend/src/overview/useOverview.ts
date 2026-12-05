// The overview's counts and the latest turns, loaded together and reloaded on request.
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { AuditRow, Overview } from "../types";

const TURNS_SHOWN = 6;

export function useOverview() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [latest, setLatest] = useState<AuditRow[]>([]);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [counts, turns] = await Promise.all([api.overview(), api.audit(TURNS_SHOWN)]);
      setOverview(counts);
      setLatest(turns);
      setLoadedAt(new Date());
      setError("");
    } catch (failure) {
      setError((failure as Error).message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { overview, latest, loadedAt, error, refresh };
}
