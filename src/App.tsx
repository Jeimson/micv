import { useCallback, useEffect, useState } from "react";
import { CvPage } from "./components/cv/CvPage";
import { Backdrop } from "./components/layout/Backdrop";
import { LoginView } from "./components/panel/LoginForm";
import { PanelLoading } from "./components/panel/PanelShell";
import { TasksPanel } from "./components/panel/TasksPanel";
import { useHashRoute } from "./hooks/useHashRoute";
import { useSession } from "./hooks/useSession";
import { prefersReducedMotion } from "./lib/utils";

const CV_TITLE = "Jeimson Lanz Almedo — Desarrollador Full Stack";
const PANEL_TITLE = "Panel de postulaciones — Jeimson Lanz Almedo";

const SESSION_EXPIRED_NOTICE =
  "Tu sesión ha caducado o ya no es válida. Inicia sesión de nuevo para continuar.";

function scrollToTop(): void {
  if (typeof window === "undefined") return;
  document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
}

/**
 * Ruta del panel (`#/panel`): exige sesión de Auth.js.
 * - Cargando → esqueleto.
 * - Sin sesión → formulario de acceso (con aviso si la sesión caducó).
 * - Con sesión → `TasksPanel` (postulaciones, ATS y entrevistas).
 */
function PanelRoute() {
  const { status, session, refresh } = useSession();
  const [notice, setNotice] = useState<string | null>(null);

  const handleSessionExpired = useCallback(() => {
    setNotice(SESSION_EXPIRED_NOTICE);
    void refresh();
  }, [refresh]);

  const handleAuthenticated = useCallback(async () => {
    setNotice(null);
    await refresh();
  }, [refresh]);

  if (status === "loading") return <PanelLoading />;

  if (status === "unauthenticated" || !session) {
    return <LoginView notice={notice} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <TasksPanel
      session={session}
      onSessionExpired={handleSessionExpired}
      refreshSession={refresh}
    />
  );
}

/** Aplicación: enruta por hash entre el CV (`#/`) y el panel privado (`#/panel`). */
export default function App() {
  const route = useHashRoute();
  const page = route.page;
  const anchor = route.page === "cv" ? route.anchor : null;

  useEffect(() => {
    document.title = page === "panel" ? PANEL_TITLE : CV_TITLE;
  }, [page]);

  useEffect(() => {
    if (page === "panel") {
      scrollToTop();
      return;
    }

    if (!anchor) {
      scrollToTop();
      return;
    }

    const scrollToAnchor = () => {
      const element = document.getElementById(anchor);
      if (!element) return;
      const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
      if (typeof element.scrollIntoView === "function") {
        try {
          element.scrollIntoView({ behavior, block: "start" });
        } catch {
          element.scrollIntoView();
        }
      }
      if (anchor === "contenido" && typeof (element as HTMLElement).focus === "function") {
        (element as HTMLElement).focus({ preventScroll: true });
      }
    };

    if (typeof window.requestAnimationFrame !== "function") {
      scrollToAnchor();
      return undefined;
    }

    const frame = window.requestAnimationFrame(scrollToAnchor);
    return () => window.cancelAnimationFrame(frame);
  }, [page, anchor]);

  return (
    <>
      <Backdrop />
      {page === "panel" ? <PanelRoute /> : <CvPage />}
    </>
  );
}
