// The running service's own account of itself, which anyone may read: how many labels and
// passages are loaded. The landing page shows these numbers rather than writing them down.
import { useEffect, useState } from "react";
import { api } from "../api";
import type { Health } from "../types";

export function useHealth() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch((failure: Error) => setError(failure.message));
  }, []);

  return { health, error };
}
