import { Calendar, ChevronRight, ExternalLink, MapPin } from "lucide-react";
import { experiences } from "../../data/cv";
import { cn } from "../../lib/utils";
import { Badge } from "../ui/Badge";
import { Chip } from "../ui/Chip";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

/** 02 · Experiencia: timeline vertical con logros, stack, fechas y ubicación. */
export function ExperienceSection() {
  return (
    <section
      id="experiencia"
      aria-labelledby="experiencia-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="02"
            eyebrow="Experiencia profesional"
            title="Trayectoria construyendo software que mueve operaciones"
            lead="Cuatro etapas que recorren e-commerce, infraestructura, ERP/Intranet y productos SaaS, siempre con foco en resultados de negocio."
            titleId="experiencia-title"
          />
        </Reveal>

        <ol className="relative mt-12 space-y-8 sm:space-y-10">
          <span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-[11px] w-px bg-gradient-to-b from-accent/70 via-line-strong to-transparent"
          />

          {experiences.map((experience, index) => (
            <li key={experience.id} className="relative pl-9 sm:pl-12">
              <span
                aria-hidden="true"
                className="timeline-node absolute top-2 left-0 flex size-6 items-center justify-center rounded-full border border-accent/40 bg-bg"
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    experience.current || index === 0 ? "bg-accent" : "bg-accent/45",
                  )}
                />
              </span>

              <Reveal>
                <article className="experience-card group rounded-2xl border border-line bg-panel/70 p-5 hover:-translate-y-0.5 hover:border-accent/35 hover:bg-panel sm:p-7">
                  <header className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-6">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                          {experience.role}
                        </p>
                        <h3 className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-fg uppercase sm:text-2xl">
                          {experience.companyUrl ? (
                            <a
                              href={experience.companyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-sm decoration-accent/50 underline-offset-4 transition-colors hover:text-accent hover:underline"
                            >
                              {experience.company}
                              <ExternalLink className="size-4 shrink-0 opacity-60" aria-hidden="true" />
                              <span className="sr-only">(se abre en una pestaña nueva)</span>
                            </a>
                          ) : (
                            experience.company
                          )}
                        </h3>
                        {experience.client && (
                          <p className="mt-1.5 text-sm text-muted">{experience.client}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col gap-1.5 text-sm md:items-end">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-fg">
                          <Calendar className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                          {experience.period}
                        </span>
                        <span className="inline-flex items-start gap-1.5 text-xs leading-snug text-subtle md:text-right">
                          <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          {experience.location}
                        </span>
                        {experience.current && (
                          <Badge tone="accent" dot pulse className="md:self-end">
                            Actual
                          </Badge>
                        )}
                      </div>
                    </div>

                    <p className="text-[0.95rem] leading-relaxed text-muted">{experience.summary}</p>
                  </header>

                  <ul className="mt-5 space-y-2.5" aria-label={`Logros en ${experience.company}`}>
                    {experience.achievements.map((achievement, achievementIndex) => (
                      <li
                        key={achievementIndex}
                        className="flex gap-2.5 text-sm leading-relaxed text-fg"
                      >
                        <ChevronRight
                          className="mt-0.5 size-4 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                        <span>{achievement}</span>
                      </li>
                    ))}
                  </ul>

                  <ul
                    className="mt-6 flex flex-wrap gap-1.5"
                    aria-label={`Stack tecnológico en ${experience.company}`}
                  >
                    {experience.stack.map((technology) => (
                      <li key={technology}>
                        <Chip>{technology}</Chip>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
