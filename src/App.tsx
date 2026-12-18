import { useEffect } from "react";
import { CvPage } from "./components/cv/CvPage";
import { Backdrop } from "./components/layout/Backdrop";
import { TasksPanel } from "./components/panel/TasksPanel";
import { useHashRoute } from "./hooks/useHashRoute";
import { prefersReducedMotion } from "./lib/utils";

const CV_TITLE = "Jeimson Lanz Almedo — Desarrollador Full Stack";
const PANEL_TITLE = "Panel de postulaciones — Jeimson Lanz Almedo";

function scrollToTop(): void {
  if (typeof window === "undefined") return;
  document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
}

/** Aplicación: enruta por hash entre el CV (`#/`) y el panel de tareas (`#/panel`). */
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
      {page === "panel" ? <TasksPanel /> : <CvPage />}
    </>
  );
}
