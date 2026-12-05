// Where this browser stands in the access flow, kept current while the owner is deciding.
import { useCallback, useEffect, useState } from "react";
import { access } from "../api";
import type { AccessState } from "../types";

const MILLISECONDS_BETWEEN_CHECKS_WHILE_PENDING = 5000;

export function useAccess() {
  const [state, setState] = useState<AccessState | null>(null); // null until the first answer
  const [unreachable, setUnreachable] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setState(await access.me());
      setUnreachable(false);
    } catch {
      setUnreachable(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // While the owner has not decided, ask again every few seconds so the page opens by itself.
  useEffect(() => {
    if (state?.status !== "pending" && !unreachable) return;
    const timer = window.setInterval(refresh, MILLISECONDS_BETWEEN_CHECKS_WHILE_PENDING);
    return () => window.clearInterval(timer);
  }, [state?.status, unreachable, refresh]);

  const signOut = async () => setState(await access.signOut());

  return { state, unreachable, setState, refresh, signOut };
}
