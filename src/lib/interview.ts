import type { InterviewCategory, InterviewQuestion } from "../data/interview";

/** Orden y etiquetas de las categorías de preguntas de entrevista. */
export const INTERVIEW_CATEGORIES: InterviewCategory[] = ["Técnica", "Proyectos", "Conductual", "Rol y equipo"];

export type InterviewFilter = InterviewCategory | "Todas";

/** Convierte una respuesta STAR en texto plano listo para copiar. */
export function formatAnswerForCopy(q: InterviewQuestion): string {
  const lines: string[] = [
    q.question,
    "",
    `S — Situación: ${q.situation}`,
    "",
    "A — Acción:",
    ...q.action.map((item, index) => `${index + 1}. ${item}`),
    "",
    `R — Resultado: ${q.result}`,
  ];

  if (q.closing) {
    lines.push("", `Cierre: ${q.closing}`);
  }

  lines.push("", `Palabras clave: ${q.keywords.join(", ")}`);
  return lines.join("\n");
}
