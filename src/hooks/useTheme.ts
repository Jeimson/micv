import { useCallback, useEffect, useState } from "react";

export type Theme = "dark" | "light";

/**
 * Clave de `localStorage` y atributo del `<html>` compartidos con el script
 * síncrono de `index.html`, que aplica el tema antes de pintar.
 */
export const THEME_STORAGE_KEY = "micv-theme";
export const THEME_ATTRIBUTE = "data-theme";

/** Mismo `theme-color` que usa el script inline de `index.html`. */
const THEME_COLOR: Record<Theme, string> = {
  dark: "#06090f",
  light: "#f8fafc",
};

function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

function getStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function readStoredTheme(): Theme | null {
  try {
    const value = getStorage()?.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function readSystemTheme(): Theme {
  try {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
  } catch {
    // matchMedia no disponible (p. ej. jsdom).
  }
  return "dark";
}

/**
 * Estado inicial del tema: atributo `data-theme` del `<html>` (ya aplicado por
 * `index.html`) → preferencia guardada → `prefers-color-scheme` → oscuro.
 */
export function readInitialTheme(): Theme {
  if (typeof document !== "undefined") {
    const attribute = document.documentElement.getAttribute(THEME_ATTRIBUTE);
    if (isTheme(attribute)) return attribute;
  }
  return readStoredTheme() ?? readSystemTheme();
}

function persistTheme(theme: Theme): void {
  try {
    getStorage()?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Almacenamiento bloqueado o no disponible: el tema sigue funcionando en memoria.
  }
}

/** Refleja el tema en el DOM: `data-theme` y metas `color-scheme` / `theme-color`. */
export function applyThemeToDocument(theme: Theme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (root.getAttribute(THEME_ATTRIBUTE) !== theme) {
    root.setAttribute(THEME_ATTRIBUTE, theme);
  }
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (schemeMeta) schemeMeta.setAttribute("content", theme);
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) themeColorMeta.setAttribute("content", THEME_COLOR[theme]);
}

export interface UseThemeResult {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

/**
 * Tema claro/oscuro del sitio.
 * - Persiste en `localStorage["micv-theme"]` (mismo key que `index.html`).
 * - Cambia `data-theme` en `<html>` y actualiza `color-scheme` / `theme-color`.
 * - Sin preferencia guardada sigue `prefers-color-scheme` (inicial y en cambios).
 * - Guardas para entornos sin `matchMedia`/`localStorage` (jsdom).
 */
export function useTheme(): UseThemeResult {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Sin preferencia guardada, acompaña los cambios del tema del sistema.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;

    let query: MediaQueryList;
    try {
      query = window.matchMedia("(prefers-color-scheme: light)");
    } catch {
      return undefined;
    }

    const onChange = (event: MediaQueryListEvent) => {
      if (readStoredTheme() !== null) return;
      setThemeState(event.matches ? "light" : "dark");
    };

    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    }
    return undefined;
  }, []);

  const setTheme = useCallback((next: Theme) => {
    persistTheme(next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    persistTheme(next);
    setThemeState(next);
  }, [theme]);

  return { theme, toggleTheme, setTheme };
}
