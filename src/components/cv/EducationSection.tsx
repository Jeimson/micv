import {
  BookOpen,
  GraduationCap,
  Languages,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Users,
} from "lucide-react";
import { education, languages, references, software, training } from "../../data/cv";
import { Badge } from "../ui/Badge";
import { Chip } from "../ui/Chip";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

function SubHeading({
  icon: Icon,
  children,
  id,
}: {
  icon: typeof GraduationCap;
  children: string;
  id?: string;
}) {
  return (
    <h3
      id={id}
      className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-fg"
    >
      <Icon className="size-5 shrink-0 text-accent" aria-hidden="true" />
      {children}
    </h3>
  );
}

/** 05 · Formación académica, capacitaciones, idiomas, software y referencias. */
export function EducationSection() {
  return (
    <section
      id="formacion"
      aria-labelledby="formacion-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="05"
            eyebrow="Formación y credenciales"
            title="Base académica, idiomas y aprendizaje continuo"
            lead="Formación híbrida en administración e informática, complementada con capacitación intensiva de inglés y actualización técnica permanente."
            titleId="formacion-title"
          />
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Reveal>
              <div className="h-full rounded-2xl border border-line bg-panel/70 p-6 sm:p-7">
                <SubHeading icon={GraduationCap}>Formación académica</SubHeading>
                <ul className="mt-5 space-y-4">
                  {education.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-line bg-bg/50 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-accent">
                          {item.level}
                        </p>
                        <span className="rounded-md border border-line bg-panel-2 px-2 py-0.5 font-mono text-xs text-muted">
                          {item.year}
                        </span>
                      </div>
                      <h4 className="mt-2 font-display text-lg font-semibold leading-snug tracking-tight text-fg">
                        {item.degree}
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{item.institution}</p>
                      <p className="mt-2.5 flex items-center gap-1.5 text-xs text-subtle">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        {item.location}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <div className="h-full rounded-2xl border border-line bg-panel/70 p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <SubHeading icon={BookOpen}>Capacitaciones</SubHeading>
                  <span className="font-mono text-xs text-subtle">
                    {training.reduce((total, item) => total + (parseInt(item.hours, 10) || 0), 0)} h ·{" "}
                    {Array.from(new Set(training.map((item) => item.year))).join(" · ")}
                  </span>
                </div>
                <ul className="mt-5 space-y-3">
                  {training.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-2 rounded-xl border border-line bg-bg/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-medium leading-snug text-fg">{item.title}</p>
                        <p className="mt-0.5 text-sm leading-relaxed text-muted">
                          {item.institution}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge tone="accent">{item.hours}</Badge>
                        <Badge tone="neutral">{item.year}</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Reveal delay={60}>
              <div className="rounded-2xl border border-line bg-panel/70 p-6 sm:p-7">
                <SubHeading icon={Languages}>Idiomas</SubHeading>
                <ul className="mt-5 space-y-4">
                  {languages.map((language) => (
                    <li key={language.name} className="rounded-xl border border-line bg-bg/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-fg">{language.name}</span>
                        <Badge tone={language.name === "Inglés" ? "accent" : "warm"}>
                          {language.level}
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{language.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={140}>
              <div className="rounded-2xl border border-line bg-panel/70 p-6 sm:p-7">
                <SubHeading icon={Monitor}>Software y herramientas</SubHeading>
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Software y herramientas">
                  {software.map((tool) => (
                    <li key={tool}>
                      <Chip>{tool}</Chip>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>

        <div id="referencias" className="scroll-mt-28">
          <Reveal className="mt-6">
            <div className="rounded-2xl border border-line bg-panel/70 p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SubHeading icon={Users}>Referencias profesionales</SubHeading>
                <span className="font-mono text-xs text-subtle">
                  {references.length} contactos
                </span>
              </div>
              <ul className="mt-5 grid gap-4 md:grid-cols-2">
                {references.map((reference) => (
                  <li
                    key={reference.email}
                    className="rounded-xl border border-line bg-bg/50 p-5"
                  >
                    <p className="font-display text-base font-semibold tracking-tight text-fg">
                      {reference.name}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      {reference.role} · {reference.company}
                    </p>
                    <div className="mt-3 flex flex-col gap-1 text-sm">
                      <a
                        href={reference.phoneHref}
                        className="inline-flex min-h-9 items-center gap-2 rounded-sm text-fg transition-colors hover:text-accent"
                      >
                        <Phone className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                        {reference.phone}
                      </a>
                      <a
                        href={`mailto:${reference.email}`}
                        className="inline-flex min-h-9 items-center gap-2 rounded-sm break-all text-fg transition-colors hover:text-accent"
                      >
                        <Mail className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
                        {reference.email}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
