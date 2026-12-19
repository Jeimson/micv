import { CircleCheck, Hash } from "lucide-react";
import { atsMatch, keywords } from "../../data/cv";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

/** 02 · Coincidencia ATS (panel): matriz de palabras clave con evidencia real y keywords de filtro. */
export function AtsMatchSection() {
  return (
    <section
      id="coincidencia-ats"
      aria-labelledby="ats-title"
      className="scroll-mt-24"
    >
      <Reveal>
        <SectionHeading
          number="02"
          eyebrow="Coincidencia ATS"
          title="Palabras clave con evidencia real"
          lead="Términos que buscan los filtros ATS y los reclutadores, cada uno respaldado por experiencia verificable en el CV."
          titleId="ats-title"
        />
      </Reveal>

      <Reveal className="mt-8">
        <div className="rounded-2xl border border-line bg-panel/70 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
                Evidencia verificable
              </p>
              <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                Matriz de coincidencia con la vacante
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

      <Reveal className="mt-5" delay={80}>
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
    </section>
  );
}
