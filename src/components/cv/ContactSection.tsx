import { Download, Mail, MapPin, Phone, Send } from "lucide-react";
import { profile } from "../../data/cv";
import { printCv } from "../../lib/utils";
import { buttonClasses } from "../ui/Button";
import { CopyButton } from "../ui/CopyButton";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

const MAILTO_HREF = `mailto:${profile.email}?subject=${encodeURIComponent(
  "Oportunidad como Desarrollador Full Stack",
)}`;

function ContactLabel({ children }: { children: string }) {
  return (
    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-subtle">
      {children}
    </p>
  );
}

/** 07 · Contacto: email (mailto + copiar), teléfonos (tel:), ubicación y CTA final. */
export function ContactSection() {
  return (
    <section
      id="contacto"
      aria-labelledby="contacto-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="07"
            eyebrow="Contacto"
            title="Hablemos de tu próximo reto"
            lead="Disponible para nuevos retos en modalidad remota o híbrida. Escríbeme y conversamos sobre cómo puedo aportar a tu equipo desde el primer día."
            titleId="contacto-title"
          />
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div className="h-full rounded-2xl border border-line bg-panel/70 p-5 sm:p-7">
              <ul className="grid h-full gap-4 sm:grid-cols-2">
                <li className="rounded-xl border border-line bg-bg/50 p-5 sm:col-span-2">
                  <ContactLabel>Correo electrónico</ContactLabel>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-3">
                    <a
                      href={`mailto:${profile.email}`}
                      className="inline-flex min-h-10 items-center gap-2.5 rounded-lg break-all font-display text-lg font-semibold tracking-tight text-fg transition-colors hover:text-accent sm:text-xl"
                    >
                      <Mail className="size-5 shrink-0 text-accent" aria-hidden="true" />
                      {profile.email}
                    </a>
                    <CopyButton
                      text={profile.email}
                      label="Copiar"
                      copiedLabel="Copiado"
                      variant="secondary"
                      size="sm"
                    />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Escríbeme directamente o usa el botón «Escribir correo» para abrir tu cliente
                    de email con el asunto listo.
                  </p>
                </li>

                <li className="rounded-xl border border-line bg-bg/50 p-5">
                  <ContactLabel>Teléfonos</ContactLabel>
                  <ul className="mt-2 space-y-1">
                    {profile.phones.map((phone) => (
                      <li key={phone.href}>
                        <a
                          href={phone.href}
                          className="inline-flex min-h-10 items-center gap-2.5 rounded-lg text-[0.95rem] font-medium text-fg transition-colors hover:text-accent"
                        >
                          <Phone className="size-4 shrink-0 text-accent" aria-hidden="true" />
                          {phone.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>

                <li className="rounded-xl border border-line bg-bg/50 p-5">
                  <ContactLabel>Ubicación</ContactLabel>
                  <p className="mt-2.5 flex items-start gap-2.5 text-[0.95rem] leading-snug font-medium text-fg">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{profile.location}</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Disponible para trabajo remoto o híbrido.
                  </p>
                </li>
              </ul>
            </div>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-5">
            <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[0.12] via-panel to-panel p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-accent/15 blur-3xl"
              />
              <div className="relative">
                <p className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-warm/30 bg-warm/[0.08] px-3.5 py-1.5 text-xs font-medium leading-snug text-warm">
                  <span className="size-1.5 shrink-0 rounded-full bg-warm" aria-hidden="true" />
                  {profile.availability}
                </p>
                <h3 className="mt-5 font-display text-2xl font-semibold leading-tight tracking-tight text-fg">
                  ¿Tienes un puesto o proyecto en mente?
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Cuéntame el reto y conversamos sobre cómo puedo aportar desde el primer día.
                </p>
              </div>

              <div className="relative mt-8 flex flex-col gap-3 print:hidden">
                <a href={MAILTO_HREF} className={buttonClasses({ size: "lg", className: "w-full" })}>
                  <Send className="size-4" aria-hidden="true" />
                  Escribir correo
                </a>
                <button
                  type="button"
                  onClick={printCv}
                  className={buttonClasses({
                    variant: "secondary",
                    size: "lg",
                    className: "w-full",
                  })}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Descargar CV
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
