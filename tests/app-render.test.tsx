/**
 * Pruebas de render del CV en `#/` y de la navegación por hash CV ↔ panel.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";
import { experiences, profile, references } from "../src/data/cv";
import { elevatorPitch, interviewQuestions, questionsForInterviewer } from "../src/data/interview";

const CV_TITLE = "Jeimson Lanz Almedo — Desarrollador Full Stack";
const PANEL_TITLE = "Panel de postulaciones — Jeimson Lanz Almedo";

function navigateHash(hash: string): void {
  act(() => {
    window.history.replaceState(null, "", `/${hash}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

function stubEmptyTasksFetch(): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ tasks: [] }),
    json: async () => ({ tasks: [] }),
  })) as unknown as ReturnType<typeof vi.fn>;
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  window.history.replaceState(null, "", "/#/");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/#/");
  document.title = "";
});

describe("CV en #/", () => {
  it("renderiza la identidad, las secciones principales, pitch, preguntas y referencias", () => {
    render(<App />);

    // Identidad y propuesta de valor.
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(profile.name);
    expect(screen.getAllByText(/Desarrollador Full Stack/).length).toBeGreaterThan(0);
    expect(screen.getByText(profile.headline)).toBeInTheDocument();
    expect(screen.getByText(profile.subheadline)).toBeInTheDocument();
    expect(screen.getAllByText(profile.email).length).toBeGreaterThan(0);
    expect(document.title).toBe(CV_TITLE);

    // Secciones principales (h2 con eyebrow accesible) e ids de anclaje.
    const sectionHeadings: Array<[string, string]> = [
      ["perfil", "Perfil profesional"],
      ["experiencia", "Experiencia profesional"],
      ["proyectos", "Proyectos destacados"],
      ["habilidades", "Habilidades"],
      ["formacion", "Formación y credenciales"],
      ["entrevista", "Preparación de entrevistas"],
      ["contacto", "Contacto"],
    ];
    for (const [id, eyebrow] of sectionHeadings) {
      expect(document.getElementById(id), `sección #${id}`).not.toBeNull();
      expect(
        screen.getByRole("heading", { level: 2, name: new RegExp(`^${eyebrow}:`) }),
      ).toBeInTheDocument();
    }
    expect(document.getElementById("inicio")).not.toBeNull();

    // Experiencia y proyectos reales desde src/data.
    expect(
      screen.getByRole("link", { name: new RegExp(experiences[0].company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }),
    ).toHaveAttribute("href", experiences[0].companyUrl ?? "");
    expect(screen.getByRole("heading", { level: 3, name: "Apuntemédico" })).toBeInTheDocument();
    expect(screen.getByText("Sistema de Parcelas e Inhumaciones")).toBeInTheDocument();

    // Pitch de entrevista y banco completo de preguntas.
    expect(screen.getByRole("heading", { level: 3, name: elevatorPitch.title })).toBeInTheDocument();
    expect(screen.getByText(elevatorPitch.script)).toBeInTheDocument();

    const questionsList = screen.getByRole("list", { name: "Preguntas de entrevista" });
    const questionButtons = within(questionsList).getAllByRole("button");
    expect(questionButtons).toHaveLength(interviewQuestions.length);
    expect(within(questionsList).getByText(interviewQuestions[0].question)).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { level: 3, name: "Preguntas para el entrevistador" }),
    ).toBeInTheDocument();
    expect(screen.getByText(questionsForInterviewer[0].question)).toBeInTheDocument();

    // Referencias profesionales visibles.
    expect(screen.getByText(references[0].name)).toBeInTheDocument();
    expect(screen.getByText(references[0].email)).toBeInTheDocument();
    expect(screen.getByText(references[1].name)).toBeInTheDocument();
  });

  it("permite desplegar una pregunta de entrevista y filtrar por categoría", async () => {
    const user = userEvent.setup();
    render(<App />);

    const questionsList = screen.getByRole("list", { name: "Preguntas de entrevista" });
    const firstQuestion = interviewQuestions[0];
    const firstButton = within(questionsList).getAllByRole("button")[0];

    expect(firstButton).toHaveAttribute("aria-expanded", "false");
    await user.click(firstButton);
    expect(firstButton).toHaveAttribute("aria-expanded", "true");

    const region = screen.getByRole("region", { name: new RegExp(firstQuestion.question.slice(0, 24)) });
    expect(within(region).getByText(firstQuestion.situation)).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: /Copiar respuesta/ })).toBeInTheDocument();

    // Filtro por categoría "Técnica".
    const tecnicaCount = interviewQuestions.filter((question) => question.category === "Técnica").length;
    const filterButton = screen.getByRole("button", { name: "Técnica" });
    await user.click(filterButton);
    expect(filterButton).toHaveAttribute("aria-pressed", "true");

    const filteredButtons = within(questionsList).getAllByRole("button");
    expect(filteredButtons).toHaveLength(tecnicaCount);
    expect(
      screen.getByText(`Mostrando ${tecnicaCount} de ${interviewQuestions.length} preguntas`),
    ).toBeInTheDocument();
  });

  it("navega entre el CV y el panel mediante hashchange y actualiza el título", async () => {
    const fetchMock = stubEmptyTasksFetch();
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(profile.name);
    expect(document.title).toBe(CV_TITLE);

    navigateHash("#/panel");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: new RegExp(profile.name) })).toBeNull();
    expect(document.title).toBe(PANEL_TITLE);
    expect(screen.getByRole("link", { name: "Volver al CV" })).toHaveAttribute("href", "#/");
    expect(await screen.findByText("Aún no tienes tareas")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    navigateHash("#/");

    expect(
      await screen.findByRole("heading", { level: 1, name: new RegExp(profile.name) }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeNull();
    expect(document.title).toBe(CV_TITLE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
