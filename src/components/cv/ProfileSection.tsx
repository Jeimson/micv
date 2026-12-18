import { CircleCheck, Layers, TrendingUp, Workflow } from "lucide-react";
import { about, atsMatch } from "../../data/cv";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

const PILLAR_ICONS = [Workflow, Layers, TrendingUp] as const;

/** 01 · Perfil: resumen ATS, pilares diferenciales y matriz de coincidencia con palabras clave. */
export function ProfileSection() {
  return (
    <section
      id="perfil"
      aria-labelledby="perfil-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="01"
            eyebrow={about.eyebrow}
            title={about.title}
            titleId="perfil-title"
          />
        </Reveal>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-7">
            <div className="space-y-5 text-[0.975rem] leading-relaxed text-muted sm:text-base">
              {about.paragraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className={
                    index === 0
                      ? "text-[1.05rem] leading-relaxed text-fg sm:text-[1.125rem]"
                      : undefined
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </Reveal>

          <div className="grid gap-4 lg:col-span-5">
            {about.pillars.map((pillar, index) => {
              const Icon = PILLAR_ICONS[index] ?? Workflow;
              return (
                <Reveal key={pillar.title} delay={index * 80}>
                  <article className="group rounded-2xl border border-line bg-panel/70 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/35 hover:bg-panel">
                    <div className="flex items-start gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold tracking-tight text-fg">
                          {pillar.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>

        <Reveal className="mt-12">
          <div className="rounded-2xl border border-line bg-panel/70 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
                  Coincidencia ATS
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                  Palabras clave con evidencia real
                </h3>
              </div>
              <p className="font-mono text-xs text-subtle">
                {atsMatch.length} coincidencias verificables
              </p>
            </div>

            <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {atsMatch.map((item) => (
                <div key={item.keyword} className="border-l-2 border-accent/30 pl-4">
                  <dt className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-accent">
                    <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
                    {item.keyword}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted">{item.evidence}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
