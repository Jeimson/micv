import { useCallback, useEffect, useRef, useState } from "react";
import { getSession, type Session } from "../lib/authApi";

export type SessionStatus = "loading" | "authenticated" | "unauthenticated";

export interface UseSessionResult {
  status: SessionStatus;
  session: Session | null;
  /** Reconsulta `/api/auth/session` y actualiza `status`/`session`. Nunca lanza. */
  refresh: () => Promise<Session | null>;
}

/**
 * Sesión de Auth.js para el panel.
 * - Carga inicial: `status: "loading"` hasta resolver la primera consulta.
 * - Si la petición falla (red caída, jsdom sin fetch, 404…), la sesión queda
 *   como `unauthenticated` en lugar de romper la interfaz.
 * - `refresh()` ignora respuestas obsoletas si se llama varias veces seguidas.
 */
export function useSession(): UseSessionResult {
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async (): Promise<Session | null> => {
    const requestId = ++requestIdRef.current;
    if (mountedRef.current) setStatus("loading");

    let next: Session | null = null;
    try {
      next = await getSession();
    } catch {
      next = null;
    }

    if (!mountedRef.current || requestId !== requestIdRef.current) return next;

    setSession(next);
    setStatus(next ? "authenticated" : "unauthenticated");
    return next;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  return { status, session, refresh };
}
