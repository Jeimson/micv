/**
 * Routing ligero por hash, sin dependencias:
 * - `#/` (o vacío, o `#seccion`) → CV de una página.
 * - `#/panel` → Panel de postulaciones.
 */

export type Route = { page: "cv"; anchor: string | null } | { page: "panel" };

export const PANEL_HASH = "#/panel";
export const CV_HASH = "#/";

export function parseHash(rawHash: string): Route {
  const hash = rawHash.replace(/^#/, "");

  if (hash === "/panel" || hash.startsWith("/panel/") || hash.startsWith("/panel?") || hash === "/panel#") {
    return { page: "panel" };
  }

  if (/^[A-Za-z][\w-]*$/.test(hash)) {
    return { page: "cv", anchor: hash };
  }

  return { page: "cv", anchor: null };
}
