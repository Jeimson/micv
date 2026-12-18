import { useCallback, useEffect, useRef, useState } from "react";
import { copyTextToClipboard } from "../lib/clipboard";

export type CopyStatus = "idle" | "copied" | "error";

/** Copia texto al portapapeles y expone un estado temporal (`idle` → `copied`/`error`). */
export function useCopyToClipboard(resetAfterMs = 2000) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      const ok = await copyTextToClipboard(text);
      setStatus(ok ? "copied" : "error");
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        timeoutRef.current = null;
        setStatus("idle");
      }, resetAfterMs);
      return ok;
    },
    [resetAfterMs],
  );

  return { status, copy };
}
