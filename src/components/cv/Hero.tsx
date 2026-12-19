import { Briefcase, Download, Mail, MapPin } from "lucide-react";
import { metrics, profile } from "../../data/cv";
import { printCv } from "../../lib/utils";
import { buttonClasses } from "../ui/Button";
import { TerminalCard } from "./TerminalCard";

/** Hero: propuesta de valor, CTAs, foto con anillo degradado, terminal y métricas. */
export function Hero() {
  return (
    <section
      id="inicio"
      aria-labelledby="hero-title"
      className="relative overflow-hidden pt-28 pb-14 sm:pt-36 sm:pb-16 lg:pt-40 lg:pb-20"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
          <div className="min-w-0">
            <p className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-warm/30 bg-warm/[0.08] px-3.5 py-1.5 text-xs font-medium leading-snug text-warm sm:rounded-full">
              <span className="relative flex size-2 shrink-0" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-warm opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-warm" />
              </span>
              {profile.availability}
            </p>

            <h1
              id="hero-title"
              className="mt-5 font-display text-[2.65rem] font-semibold leading-[1.02] tracking-[-0.03em] text-fg sm:text-6xl lg:text-[4.1rem]"
            >
              Jeimson <span className="text-gradient block">Lanz Almedo</span>
            </h1>

            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.22em] text-accent sm:text-[13px]">
                {profile.role}
              </span>
              <span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-accent/50 sm:inline-block" />
              <span className="text-sm text-subtle">{profile.roles.slice(1).join(" · ")}</span>
            </p>

            <p className="mt-5 max-w-2xl font-display text-[1.45rem] font-medium leading-[1.24] tracking-tight text-fg text-balance sm:text-[1.8rem] lg:text-[1.95rem]">
              {profile.headline}
            </p>

            <p className="mt-4 max-w-xl text-[0.975rem] leading-relaxed text-muted sm:text-base">
              {profile.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
              <a href="#contacto" className={buttonClasses({ size: "lg" })}>
                <Mail className="size-4" aria-hidden="true" />
                Contactar
              </a>
              <a
                href="#experiencia"
                className={buttonClasses({ variant: "secondary", size: "lg" })}
              >
                <Briefcase className="size-4" aria-hidden="true" />
                Ver experiencia
              </a>
              <button
                type="button"
                onClick={printCv}
                className={buttonClasses({
                  variant: "ghost",
                  size: "lg",
                  className: "border border-line",
                })}
              >
                <Download className="size-4" aria-hidden="true" />
                Descargar CV
              </button>
            </div>

            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0 text-accent" aria-hidden="true" />
                {profile.location}
              </span>
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-fg"
              >
                <Mail className="size-4 shrink-0 text-accent" aria-hidden="true" />
                {profile.email}
              </a>
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[440px] lg:max-w-none print:hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 right-0 -z-10 size-72 rounded-full bg-accent/20 blur-3xl"
            />
            <div className="relative mx-auto w-[66%] max-w-[265px] sm:w-[60%] sm:max-w-[290px]">
              <div className="hero-photo-ring rounded-full bg-gradient-to-br from-accent via-accent-2/70 to-accent/10 p-[2px]">
                <div className="rounded-full bg-bg p-1.5">
                  <img
                    src="/jeimson.png"
                    alt={`Retrato de ${profile.name}, ${profile.role}`}
                    width={320}
                    height={320}
                    className="aspect-square w-full rounded-full bg-white object-cover"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              </div>
              <p className="absolute -top-2.5 left-1/2 z-10 inline-flex max-w-[calc(100%+1.5rem)] -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-line-strong bg-bg/90 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-accent shadow-lg backdrop-blur sm:-top-3 sm:text-[10px] sm:tracking-[0.14em]">
                <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                {metrics[0].value} de experiencia
              </p>
            </div>
            <TerminalCard className="terminal-drift relative z-10 -mt-7 mx-auto w-full sm:-mt-10 sm:w-[94%] lg:-mt-12" />
          </div>
        </div>

        <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:mt-16 sm:grid-cols-4">
          {metrics.map((metric) => (
            <div
              key={metric.value}
              className="flex flex-col gap-1.5 bg-bg px-4 py-5 sm:px-5 sm:py-6"
            >
              <dt className="order-2 text-xs leading-snug text-muted sm:text-[13px]">
                {metric.label}
              </dt>
              <dd className="order-1 font-display text-[1.55rem] font-semibold tracking-tight text-fg sm:text-[1.7rem]">
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
