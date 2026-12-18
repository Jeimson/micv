import { useMemo, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  CircleCheck,
  Info,
  Lightbulb,
  ListChecks,
  MessageSquareQuote,
  Mic,
  Sparkles,
  Target,
} from "lucide-react";
import {
  elevatorPitch,
  interviewCategories,
  interviewQuestions,
  questionsForInterviewer,
  starGuide,
  targetRole,
  type InterviewCategory,
} from "../../data/interview";
import { formatAnswerForCopy, type InterviewFilter } from "../../lib/interview";
import { cn } from "../../lib/utils";
import { Badge, type BadgeTone } from "../ui/Badge";
import { Chip } from "../ui/Chip";
import { CopyButton } from "../ui/CopyButton";
import { Reveal } from "../ui/Reveal";
import { SectionHeading } from "../ui/SectionHeading";

const CATEGORY_TONE: Record<InterviewCategory, BadgeTone> = {
  Técnica: "sky",
  Proyectos: "accent",
  Conductual: "warm",
  "Rol y equipo": "neutral",
};

const STAR_GUIDE_TONES: Record<(typeof starGuide)[number]["letter"], string> = {
  S: "border-accent-2/30 bg-accent-2/[0.08] text-accent-2",
  T: "border-line-strong bg-panel-2/70 text-fg",
  A: "border-accent/30 bg-accent/[0.08] text-accent",
  R: "border-warm/30 bg-warm/[0.08] text-warm",
};

const STAR_BLOCK_TONES = {
  sky: "border-accent-2/30 bg-gradient-to-br from-accent-2/25 to-accent-2/5 text-accent-2",
  accent: "border-accent/30 bg-gradient-to-br from-accent/25 to-accent/5 text-accent",
  warm: "border-warm/30 bg-gradient-to-br from-warm/25 to-warm/5 text-warm",
} as const;

function StarBlock({
  letter,
  label,
  tone,
  children,
}: {
  letter: string;
  label: string;
  tone: keyof typeof STAR_BLOCK_TONES;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3.5">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg border font-display text-sm font-bold",
          STAR_BLOCK_TONES[tone],
        )}
      >
        {letter}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-subtle">
          {letter} · {label}
        </p>
        <div className="mt-1.5 text-sm leading-relaxed text-fg">{children}</div>
      </div>
    </div>
  );
}

/** 06 · Preparación de entrevistas: pitch, guía STAR, banco de preguntas y preguntas para el entrevistador. */
export function InterviewSection() {
  const [category, setCategory] = useState<InterviewFilter>("Todas");
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set<string>());

  const numbered = useMemo(
    () => interviewQuestions.map((question, index) => ({ question, number: index + 1 })),
    [],
  );

  const counts = useMemo(() => {
    const base = { Todas: interviewQuestions.length } as Record<InterviewFilter, number>;
    for (const item of interviewCategories) base[item] = 0;
    for (const question of interviewQuestions) base[question.category] += 1;
    return base;
  }, []);

  const filtered = useMemo(
    () =>
      numbered.filter(
        ({ question }) => category === "Todas" || question.category === category,
      ),
    [numbered, category],
  );

  const filters: InterviewFilter[] = useMemo(
    () => ["Todas", ...interviewCategories],
    [],
  );

  const toggleQuestion = (id: string) => {
    setOpenIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section
      id="entrevista"
      aria-labelledby="entrevista-title"
      className="cv-section scroll-mt-24 py-20 sm:py-24 lg:py-28 print:hidden"
    >
      <div className="cv-container mx-auto w-full max-w-[1160px] px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            number="06"
            eyebrow="Preparación de entrevistas"
            title="Respuestas listas, basadas en hechos reales"
            lead="Pitch, guía STAR y un banco de preguntas con respuestas construidas a partir de la experiencia real del CV. Todo listo para estudiar, ensayar y copiar."
            titleId="entrevista-title"
          />
        </Reveal>

        {/* Puesto objetivo */}
        <Reveal className="mt-10">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-panel/70 p-6 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-accent/10 blur-3xl"
            />
            <div className="relative grid gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <p className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
                  <Target className="size-4" aria-hidden="true" />
                  Puesto objetivo
                </p>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                  {targetRole.title}
                </h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">
                  {targetRole.description}
                </p>
              </div>
              <div className="lg:col-span-5">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-subtle">
                  Lo que se valora
                </p>
                <ul className="mt-3 space-y-2">
                  {targetRole.focus.map((item) => (
                    <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-fg">
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Pitch + puntos clave + guía STAR */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <article className="flex h-full flex-col rounded-2xl border border-line bg-panel/70 p-6 sm:p-8">
              <p className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
                <Mic className="size-4" aria-hidden="true" />
                Pitch de 30 segundos
              </p>
              <h3 className="mt-2.5 font-display text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                {elevatorPitch.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{elevatorPitch.subtitle}</p>

              <blockquote className="mt-5 flex-1 rounded-r-xl border-l-2 border-accent bg-accent/[0.05] py-4 pr-4 pl-4 text-[0.95rem] leading-relaxed text-fg sm:pl-5">
                {elevatorPitch.script}
              </blockquote>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <CopyButton
                  text={elevatorPitch.script}
                  ariaLabel="Copiar pitch de 30 segundos"
                  label="Copiar pitch"
                  copiedLabel="Copiado"
                  variant="secondary"
                  size="md"
                />
                <span className="text-xs text-subtle">
                  «Háblame de ti» · «¿Por qué aplicas a este puesto?»
                </span>
              </div>
            </article>
          </Reveal>

          <div className="flex flex-col gap-5 lg:col-span-5">
            <Reveal delay={80}>
              <article className="rounded-2xl border border-line bg-panel/70 p-6">
                <p className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent-2">
                  <Sparkles className="size-4" aria-hidden="true" />
                  Puntos clave
                </p>
                <ul className="mt-4 space-y-3">
                  {elevatorPitch.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2.5 text-sm leading-relaxed text-fg">
                      <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>

            <Reveal delay={140}>
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent-2">
                  <ListChecks className="size-4" aria-hidden="true" />
                  Método STAR
                </p>
                <p className="mt-2 text-sm text-muted">
                  Estructura cada respuesta en cuatro pasos.
                </p>
                <ul className="mt-4 grid grid-cols-2 gap-3">
                  {starGuide.map((step) => (
                    <li
                      key={step.letter}
                      className={cn("rounded-2xl border p-4", STAR_GUIDE_TONES[step.letter])}
                    >
                      <span className="font-display text-2xl font-bold leading-none">
                        {step.letter}
                      </span>
                      <p className="mt-2 font-display text-sm font-semibold text-fg">
                        {step.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{step.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Banco de preguntas */}
        <div className="mt-14">
          <Reveal>
            <div className="max-w-3xl">
              <h3 className="font-display text-2xl font-semibold tracking-tight text-fg sm:text-[1.7rem]">
                Banco de preguntas y respuestas
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
                {interviewQuestions.length} preguntas frecuentes con respuestas construidas a partir
                de experiencia real y estructuradas en STAR. Filtra por categoría, despliega cada
                pregunta y cópiala si la necesitas.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Filtrar preguntas por categoría"
                className="flex flex-wrap gap-2"
              >
                {filters.map((filter) => {
                  const active = category === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      aria-pressed={active}
                      aria-label={filter}
                      onClick={() => setCategory(filter)}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
                        active
                          ? "border-accent/50 bg-accent/15 text-accent"
                          : "border-line bg-panel/60 text-muted hover:border-line-strong hover:text-fg",
                      )}
                    >
                      {filter}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                          active ? "bg-accent/20 text-accent" : "bg-panel-2 text-subtle",
                        )}
                      >
                        {counts[filter]}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p aria-live="polite" className="font-mono text-xs text-subtle">
                Mostrando {filtered.length} de {interviewQuestions.length} preguntas
              </p>
            </div>
          </Reveal>

          <ul className="mt-6 space-y-3" aria-label="Preguntas de entrevista">
            {filtered.map(({ question, number }) => {
              const isOpen = openIds.has(question.id);
              const buttonId = `q-btn-${question.id}`;
              const panelId = `q-panel-${question.id}`;
              return (
                <li
                  key={question.id}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-panel/70 transition-colors",
                    isOpen ? "border-accent/35" : "border-line hover:border-line-strong",
                  )}
                >
                  <h4>
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleQuestion(question.id)}
                      className="flex w-full items-start gap-3 px-4 py-5 text-left sm:gap-4 sm:px-6"
                    >
                      <span className="mt-1 font-mono text-xs font-medium text-subtle tabular-nums">
                        {String(number).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <Badge tone={CATEGORY_TONE[question.category]} size="sm">
                            {question.category}
                          </Badge>
                          {question.tip && (
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-subtle">
                              Incluye tip
                            </span>
                          )}
                        </span>
                        <span className="mt-2 block font-display text-base font-semibold leading-snug tracking-tight text-fg sm:text-lg">
                          {question.question}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-bg/60 text-muted transition-transform duration-300",
                          isOpen && "rotate-180 border-accent/40 text-accent",
                        )}
                      >
                        <ChevronDown className="size-4" />
                      </span>
                    </button>
                  </h4>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                    className={cn(
                      "grid transition-[grid-template-rows] duration-300 ease-out",
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-line px-4 pt-5 pb-6 sm:px-6">
                        <div className="space-y-5">
                          <p className="flex gap-2.5 rounded-xl border border-line bg-bg/50 p-4 text-sm leading-relaxed text-muted">
                            <Info
                              className="mt-0.5 size-4 shrink-0 text-accent-2"
                              aria-hidden="true"
                            />
                            <span>
                              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-accent-2">
                                Qué evalúa ·{" "}
                              </span>
                              {question.why}
                            </span>
                          </p>

                          <div className="space-y-4">
                            <StarBlock letter="S" label="Situación" tone="sky">
                              <p>{question.situation}</p>
                            </StarBlock>

                            <StarBlock letter="A" label="Acción" tone="accent">
                              <ul className="space-y-2">
                                {question.action.map((action, actionIndex) => (
                                  <li key={actionIndex} className="flex gap-2.5">
                                    <span
                                      aria-hidden="true"
                                      className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                                    />
                                    <span>{action}</span>
                                  </li>
                                ))}
                              </ul>
                            </StarBlock>

                            <StarBlock letter="R" label="Resultado" tone="warm">
                              <p>{question.result}</p>
                            </StarBlock>
                          </div>

                          {question.closing && (
                            <div className="rounded-xl border border-accent/25 bg-accent/[0.06] p-4 text-sm leading-relaxed text-fg">
                              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
                                Cierre ·{" "}
                              </span>
                              {question.closing}
                            </div>
                          )}

                          {question.tip && (
                            <p className="flex gap-2.5 rounded-xl border border-warm/25 bg-warm/[0.07] p-4 text-sm leading-relaxed text-fg">
                              <Lightbulb
                                className="mt-0.5 size-4 shrink-0 text-warm"
                                aria-hidden="true"
                              />
                              <span>
                                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-warm">
                                  Tip ·{" "}
                                </span>
                                {question.tip}
                              </span>
                            </p>
                          )}

                          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <ul
                              className="flex flex-wrap gap-1.5"
                              aria-label="Palabras clave de la respuesta"
                            >
                              {question.keywords.map((keyword) => (
                                <li key={keyword}>
                                  <Chip>{keyword}</Chip>
                                </li>
                              ))}
                            </ul>
                            <CopyButton
                              text={formatAnswerForCopy(question)}
                              ariaLabel={`Copiar respuesta: ${question.question}`}
                              label="Copiar respuesta"
                              copiedLabel="Copiado"
                              variant="secondary"
                              size="sm"
                              className="shrink-0 self-start sm:self-auto"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Preguntas para el entrevistador */}
        <Reveal className="mt-14">
          <div className="rounded-2xl border border-line bg-panel/70 p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                <MessageSquareQuote className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-semibold tracking-tight text-fg">
                  Preguntas para el entrevistador
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                  Cinco preguntas que demuestran interés real y te ayudan a evaluar si el equipo y
                  el puesto encajan contigo.
                </p>
              </div>
            </div>

            <ol className="mt-6 grid gap-4 md:grid-cols-2">
              {questionsForInterviewer.map((item, index) => (
                <li
                  key={item.question}
                  className="flex gap-4 rounded-xl border border-line bg-bg/50 p-4 sm:p-5"
                >
                  <span className="font-mono text-sm font-semibold text-accent tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-fg">{item.question}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.why}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
