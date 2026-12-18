import { useEffect, useState } from "react";

/**
 * Devuelve el id de la sección visible en la banda central del viewport.
 * Usa IntersectionObserver con un margen que deja una franja estrecha (45%–50%)
 * para que solo una sección esté activa a la vez. Si el entorno no soporta
 * IntersectionObserver (p. ej. tests en jsdom) devuelve la primera sección.
 */
export function useScrollSpy(ids: readonly string[], enabled = true): string {
  const [active, setActive] = useState<string>(() => ids[0] ?? "");

  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === "undefined") return;

    const visibility = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibility.set(entry.target.id, entry.isIntersecting);
        }
        const next = ids.find((id) => visibility.get(id));
        if (next) setActive(next);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );

    for (const id of ids) {
      const node = document.getElementById(id);
      if (node) {
        visibility.set(id, false);
        observer.observe(node);
      }
    }

    return () => observer.disconnect();
  }, [ids, enabled]);

  return active;
}
