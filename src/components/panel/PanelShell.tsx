import type { MouseEvent, ReactNode } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { CV_HASH } from "../../lib/route";
import { buttonClasses } from "../ui/Button";
import { Logo } from "../ui/Logo";

export interface PanelShellProps {
  /** Controles extra de la cabecera (p. ej., usuario y cerrar sesión). */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Marco del panel privado: cabecera fija con marca y enlace «Volver al CV»,
 * contenido principal y pie. No se imprime (`print:hidden`).
 */
export function PanelShell({ actions, children }: PanelShellProps) {
  function handleSkip(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const main = document.getElementById("panel-main");
    if (!main) return;
    main.focus({ preventScroll: true });
    if (typeof main.scrollIntoView === "function") {
      main.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col print:hidden">
      <a
        href="#panel-main"
        onClick={handleSkip}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2.5 focus:font-semibold focus:text-ink focus:shadow-2xl"
      >
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1080px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-8">
          <a
            href={CV_HASH}
            className="flex min-w-0 shrink-0 items-center gap-2.5 rounded-xl"
            aria-label="Panel de postulaciones Jeimson Lanz Almedo — volver al CV"
          >
            <Logo />
            <span className="hidden min-w-0 flex-col leading-none md:flex">
              <span className="truncate font-display text-sm font-semibold tracking-tight text-fg">
                Panel de postulaciones
              </span>{" "}
              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Jeimson Lanz Almedo
              </span>
            </span>
          </a>

          <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
            {actions}
            <a
              href={CV_HASH}
              aria-label="Volver al CV"
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "shrink-0 px-2.5 sm:px-3.5",
              })}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Volver al CV</span>
            </a>
          </div>
        </div>
      </header>

      <main
        id="panel-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1080px] flex-1 px-5 py-10 outline-none sm:px-8 sm:py-14"
      >
        {children}
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-subtle">
        <p>
          La sesión y las tareas se gestionan en el servidor local a través de la API; no se usa
          localStorage.
        </p>
      </footer>
    </div>
  );
}

/** Esqueleto accesible mientras se comprueba la sesión del panel. */
export function PanelLoading() {
  return (
    <PanelShell>
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.24em] text-accent">
          Panel privado
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-fg text-balance sm:text-4xl">
          Panel de postulaciones
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
          Verificando tu acceso al panel privado.
        </p>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="mt-10 rounded-2xl border border-line bg-panel/60 p-6"
      >
        <div className="flex items-center gap-3 text-sm text-muted">
          <LoaderCircle className="size-4 animate-spin text-accent" aria-hidden="true" />
          Comprobando sesión…
        </div>
        <div className="mt-5 space-y-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-16 animate-pulse rounded-xl border border-line bg-panel-2/60"
            />
          ))}
        </div>
      </div>
    </PanelShell>
  );
}
