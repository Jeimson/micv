import { CircleCheck } from "lucide-react";
import { projects } from "../../data/cv";
import { Badge } from "../ui/Badge";
import { Chip } from "../ui/Chip";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

function BlockLabel({
  children,
  tone = "accent",
}: {
  children: string;
  tone?: "accent" | "warm" | "sky";
}) {
  const dot =
    tone === "warm" ? "bg-warm" : tone === "sky" ? "bg-accent-2" : "bg-accent";
  const text =
    tone === "warm" ? "text-warm" : tone === "sky" ? "text-accent-2" : "text-accent";
  return (
    <h4 className={`flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] ${text}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      {children}
    </h4>
  );
}

/** 03 · Proyectos destacados: problema, solución, resultados, enfoque y stack. */
export function ProjectsSection() {
  return (
    <section
      id="proyectos"
      aria-labelledby="proyectos-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="03"
            eyebrow="Proyectos destacados"
            title="Soluciones reales para problemas de negocio concretos"
            lead="Cuatro plataformas diseñadas y desarrolladas de extremo a extremo: del problema operativo a los resultados medibles."
            titleId="proyectos-title"
          />
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:gap-6">
          {projects.map((project, index) => (
            <Reveal key={project.id} delay={(index % 2) * 90} className="h-full">
              <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel/70 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/35 hover:bg-panel hover:shadow-[0_24px_70px_-32px_rgba(45,212,191,0.4)] sm:p-7">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />

                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium text-accent/80">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <ul className="flex flex-wrap justify-end gap-1.5" aria-label="Etiquetas de impacto">
                    {project.tags.map((tag) => (
                      <li key={tag}>
                        <Badge tone="accent" size="sm">
                          {tag}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="mt-5 font-mono text-[11px] font-medium uppercase leading-relaxed tracking-[0.16em] text-accent-2">
                  {project.kicker}
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight text-fg">
                  {project.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-subtle">{project.client}</p>

                <div className="mt-5 space-y-4 text-sm leading-relaxed">
                  <div>
                    <BlockLabel tone="warm">Problema</BlockLabel>
                    <p className="mt-2 text-muted">{project.problem}</p>
                  </div>
                  <div>
                    <BlockLabel tone="accent">Solución</BlockLabel>
                    <p className="mt-2 text-muted">{project.solution}</p>
                  </div>
                  <div>
                    <BlockLabel tone="sky">Resultados</BlockLabel>
                    <ul className="mt-2.5 space-y-2">
                      {project.results.map((result, resultIndex) => (
                        <li key={resultIndex} className="flex gap-2.5 text-fg">
                          <CircleCheck
                            className="mt-0.5 size-4 shrink-0 text-accent"
                            aria-hidden="true"
                          />
                          <span>{result}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex-1" aria-hidden="true" />

                <footer className="mt-6 border-t border-line pt-5">
                  <p className="text-xs leading-relaxed text-muted">
                    <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
                      Enfoque ·{" "}
                    </span>
                    {project.focus}
                  </p>
                  <ul
                    className="mt-3 flex flex-wrap gap-1.5"
                    aria-label={`Stack de ${project.name}`}
                  >
                    {project.stack.map((technology) => (
                      <li key={technology}>
                        <Chip>{technology}</Chip>
                      </li>
                    ))}
                  </ul>
                </footer>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
