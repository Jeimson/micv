/** Utilidades pequeñas compartidas por la UI. */

/** Une clases condicionales (estilo `clsx` minimalista, sin dependencias). */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Abre el diálogo de impresión del navegador (el CSS `@media print` deja el CV limpio). */
export function printCv(): void {
  if (typeof window !== "undefined" && typeof window.print === "function") {
    window.print();
  }
}

/** `true` si el usuario pidió reducir el movimiento a nivel de sistema. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** Fecha corta en español: "17 dic 2026". */
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("es-VE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
      .format(date)
      .replace(".", "");
  } catch {
    return date.toLocaleDateString();
  }
}

/** Fecha y hora cortas en español: "17 dic 2026, 14:05". */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("es-VE", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
      .format(date)
      .replace(".", "");
  } catch {
    return date.toLocaleString();
  }
}
