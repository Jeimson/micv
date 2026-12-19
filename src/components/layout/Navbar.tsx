import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, ClipboardList, Menu, Moon, Sun, X } from "lucide-react";
import { navItems } from "../../data/cv";
import { useScrollProgress } from "../../hooks/useScrollProgress";
import { useScrollSpy } from "../../hooks/useScrollSpy";
import { useTheme } from "../../hooks/useTheme";
import { PANEL_HASH } from "../../lib/route";
import { cn } from "../../lib/utils";
import { buttonClasses } from "../ui/Button";
import { Logo } from "../ui/Logo";

const SECTION_IDS = navItems.map((item) => item.id);

/** Navegación fija del CV: blur, progreso de scroll, sección activa y menú móvil accesible. */
export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const active = useScrollSpy(SECTION_IDS);
  const progress = useScrollProgress();
  const { theme, toggleTheme } = useTheme();
  const themeActionLabel =
    theme === "dark" ? "Activar tema claro" : "Activar tema oscuro";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    }
    return undefined;
  }, []);

  const close = useCallback(() => setOpen(false), []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 print:hidden">
      <div
        className={cn(
          "relative border-b backdrop-blur-xl transition-colors duration-300",
          scrolled || open
            ? "border-line bg-bg/85"
            : "border-transparent bg-bg/35",
        )}
      >
        <nav
          aria-label="Navegación principal"
          className="mx-auto flex h-16 w-full max-w-[1160px] items-center justify-between gap-3 px-5 sm:px-8"
        >
          <a
            href="#inicio"
            onClick={close}
            className="flex shrink-0 items-center gap-2.5 rounded-xl"
            aria-label="Jeimson Lanz Full Stack Dev — ir al inicio"
          >
            <Logo />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="font-display text-sm font-semibold tracking-tight text-fg">
                Jeimson Lanz
              </span>{" "}
              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Full Stack Dev
              </span>
            </span>
          </a>

          <ul className="hidden items-center gap-0.5 lg:flex">
            {navItems.map((item) => {
              const isActive = active === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={isActive ? "location" : undefined}
                    className={cn(
                      "inline-flex min-h-10 items-center rounded-lg px-2.5 text-[13px] font-medium transition-colors xl:px-3",
                      isActive
                        ? "bg-accent/10 text-accent"
                        : "text-muted hover:bg-panel-2/70 hover:text-fg",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={themeActionLabel}
              title={themeActionLabel}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-panel-2/50 text-muted transition-colors hover:border-accent/45 hover:bg-panel-2 hover:text-accent"
            >
              {theme === "dark" ? (
                <Sun className="size-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="size-[18px]" aria-hidden="true" />
              )}
            </button>
            <a
              href={PANEL_HASH}
              className="hidden min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-panel-2/70 hover:text-fg lg:inline-flex"
            >
              <ClipboardList className="size-4" aria-hidden="true" />
              Panel
            </a>
            <a
              href="#contacto"
              className={buttonClasses({
                size: "sm",
                className: "hidden sm:inline-flex",
              })}
            >
              Contactar
            </a>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls={open ? "mobile-menu" : undefined}
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              className="inline-flex size-11 items-center justify-center rounded-xl border border-line-strong bg-panel-2/60 text-fg transition-colors hover:border-accent/40 lg:hidden"
            >
              {open ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-transparent"
        >
          <div
            className="h-full bg-gradient-to-r from-accent to-accent-2 transition-[width] duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-bg/95 backdrop-blur-xl lg:hidden"
        >
          <nav aria-label="Navegación móvil" className="mx-auto w-full max-w-[1160px] px-5 py-4 sm:px-8">
            <ul className="grid gap-1">
              {navItems.map((item) => {
                const isActive = active === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={close}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        "flex min-h-11 items-center justify-between rounded-xl px-3.5 text-[15px] font-medium transition-colors",
                        isActive
                          ? "bg-accent/10 text-accent"
                          : "text-fg hover:bg-panel-2/70",
                      )}
                    >
                      {item.label}
                      <ChevronRight
                        className={cn("size-4", isActive ? "text-accent" : "text-subtle")}
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <a
                href="#contacto"
                onClick={close}
                className={buttonClasses({ size: "md", className: "w-full" })}
              >
                Contactar
              </a>
              <a
                href={PANEL_HASH}
                onClick={close}
                className={buttonClasses({ variant: "secondary", size: "md", className: "w-full" })}
              >
                <ClipboardList className="size-4" aria-hidden="true" />
                Panel
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
