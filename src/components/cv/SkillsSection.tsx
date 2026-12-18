import {
  Briefcase,
  Hash,
  LayoutTemplate,
  Network,
  Server,
  Users,
  Wrench,
} from "lucide-react";
import { keywords, skillGroups } from "../../data/cv";
import { Chip } from "../ui/Chip";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

const GROUP_ICONS = [LayoutTemplate, Server, Network, Briefcase, Wrench, Users] as const;

/** 04 · Habilidades: grupos con chips (sin barras de porcentaje inventadas) + keywords ATS. */
export function SkillsSection() {
  return (
    <section
      id="habilidades"
      aria-labelledby="habilidades-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="04"
            eyebrow="Habilidades"
            title="Stack técnico y capacidades de gestión"
            lead="Tecnología y criterio de negocio para cubrir el ciclo completo: interfaz, backend, datos, integraciones y adopción."
            titleId="habilidades-title"
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {skillGroups.map((group, index) => {
            const Icon = GROUP_ICONS[index] ?? LayoutTemplate;
            return (
              <Reveal key={group.id} delay={(index % 3) * 70} className="h-full">
                <article className="flex h-full flex-col rounded-2xl border border-line bg-panel/70 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/35 hover:bg-panel sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-fg">
                      {group.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{group.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`Habilidades de ${group.title}`}>
                    {group.skills.map((skill) => (
                      <li key={skill}>
                        <Chip>{skill}</Chip>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-6">
          <div className="rounded-2xl border border-line bg-panel/60 p-5 sm:p-6">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
              Palabras clave para filtros ATS
            </p>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Palabras clave ATS">
              {keywords.map((keyword) => (
                <li key={keyword}>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/[0.07] px-3 py-1.5 font-mono text-xs text-fg">
                    <Hash className="size-3 text-accent" aria-hidden="true" />
                    {keyword}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
