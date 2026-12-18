import { ArrowUp, ClipboardList, Mail } from "lucide-react";
import { profile } from "../../data/cv";
import { PANEL_HASH } from "../../lib/route";
import { Logo } from "../ui/Logo";

/** Pie del CV con enlace destacado al panel de postulaciones. */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-bg/60 print:hidden">
      <div className="mx-auto w-full max-w-[1160px] px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <p className="font-display text-sm font-semibold tracking-tight text-fg">
                {profile.name}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {profile.role} · {profile.location}
              </p>
            </div>
          </div>

          <nav aria-label="Enlaces del pie" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <a
              href="#inicio"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-muted transition-colors hover:text-fg"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
              Volver arriba
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-muted transition-colors hover:text-fg"
            >
              <Mail className="size-4" aria-hidden="true" />
              Correo
            </a>
            <a
              href={PANEL_HASH}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 text-sm font-semibold text-accent transition-colors hover:border-accent/50 hover:bg-accent/15"
            >
              <ClipboardList className="size-4" aria-hidden="true" />
              Panel de postulaciones
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-6 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {profile.name}. CV interactivo.
          </p>
          <p className="font-mono">React 19 · TypeScript · Tailwind CSS v4 · API Node.js</p>
        </div>
      </div>
    </footer>
  );
}
