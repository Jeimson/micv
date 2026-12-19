/**
 * Pruebas de render del CV en `#/` y de la navegación por hash CV ↔ panel.
 *
 * El CV ya no muestra ATS ni preparación de entrevistas: esas secciones viven
 * en el panel privado (`#/panel`) y requieren sesión de Auth.js.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import App from "../src/App";
import { experiences, navItems, profile, references } from "../src/data/cv";

const CV_TITLE = "Jeimson Lanz Almedo — Desarrollador Full Stack";
const PANEL_TITLE = "Panel de postulaciones — Jeimson Lanz Almedo";

const TEST_SESSION = {
  user: { name: "Jeimson", role: "owner" },
  role: "owner",
  expires: "2027-01-01T00:00:00.000Z",
};

function jsonResponse(payload: unknown, status = 200): Response {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
    json: async () => (body.length > 0 ? (JSON.parse(body) as unknown) : null),
  } as unknown as Response;
}

function navigateHash(hash: string): void {
  act(() => {
    window.history.replaceState(null, "", `/${hash}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

function stubApiFetch(authenticated: boolean): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const pathname = raw.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    if (pathname === "/api/auth/session") {
      return jsonResponse(authenticated ? TEST_SESSION : null);
    }
    if (pathname === "/api/tasks") {
      if (!authenticated) return jsonResponse({ error: "No autorizado" }, 401);
      return jsonResponse({ tasks: [] });
    }
    return jsonResponse({ error: "Ruta no encontrada" }, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock as unknown as ReturnType<typeof vi.fn>;
}

function requestedPaths(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls.map((args) => {
    const input = args[0] as RequestInfo | URL;
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    return raw.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  });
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
  it("renderiza identidad, secciones principales, experiencia, referencias y navegación sin ATS ni entrevistas", () => {
    render(<App />);

    // Identidad y propuesta de valor.
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(profile.name);
    expect(screen.getAllByText(/Desarrollador Full Stack/).length).toBeGreaterThan(0);
    expect(screen.getByText(profile.headline)).toBeInTheDocument();
    expect(screen.getByText(profile.subheadline)).toBeInTheDocument();
    expect(screen.getAllByText(profile.email).length).toBeGreaterThan(0);
    expect(document.title).toBe(CV_TITLE);

    // Secciones principales del CV (h2 con eyebrow accesible) e ids de anclaje.
    const sectionHeadings: Array<[string, string]> = [
      ["perfil", "Perfil profesional"],
      ["experiencia", "Experiencia profesional"],
      ["proyectos", "Proyectos destacados"],
      ["habilidades", "Habilidades"],
      ["formacion", "Formación y credenciales"],
      ["contacto", "Contacto"],
    ];
    for (const [id, eyebrow] of sectionHeadings) {
      expect(document.getElementById(id), `sección #${id}`).not.toBeNull();
      expect(
        screen.getByRole("heading", { level: 2, name: new RegExp(`^${eyebrow}:`) }),
      ).toBeInTheDocument();
    }
    expect(document.getElementById("inicio")).not.toBeNull();

    // Las secciones privadas (ATS y entrevistas) ya NO se renderizan en el CV.
    expect(document.getElementById("entrevista")).toBeNull();
    expect(document.getElementById("coincidencia-ats")).toBeNull();
    expect(
      screen.queryByRole("heading", { level: 2, name: /Preparación de entrevistas/ }),
    ).toBeNull();
    expect(screen.queryByText("Coincidencia ATS")).toBeNull();
    expect(screen.queryByRole("list", { name: "Preguntas de entrevista" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Técnica" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3, name: "Preguntas para el entrevistador" })).toBeNull();
    expect(screen.queryByText("Palabras clave para filtros ATS")).toBeNull();

    // Navegación principal: ítems del CV + acceso al panel, sin «Entrevista».
    expect(navItems.some((item) => item.id === "entrevista")).toBe(false);
    const nav = screen.getByRole("navigation", { name: "Navegación principal" });
    for (const item of navItems) {
      expect(within(nav).getByRole("link", { name: item.label })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: "Panel" })).toHaveAttribute("href", "#/panel");
    expect(within(nav).queryByRole("link", { name: /Entrevista/i })).toBeNull();

    // Experiencia y proyectos reales desde src/data.
    expect(
      screen.getByRole("link", {
        name: new RegExp(experiences[0].company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      }),
    ).toHaveAttribute("href", experiences[0].companyUrl ?? "");
    expect(screen.getByRole("heading", { level: 3, name: "Apuntemédico" })).toBeInTheDocument();
    expect(screen.getByText("Sistema de Parcelas e Inhumaciones")).toBeInTheDocument();

    // Referencias profesionales visibles.
    expect(screen.getByText(references[0].name)).toBeInTheDocument();
    expect(screen.getByText(references[0].email)).toBeInTheDocument();
    expect(screen.getByText(references[1].name)).toBeInTheDocument();
  });

  it("navega entre el CV y el panel autenticado mediante hashchange y actualiza el título", async () => {
    const fetchMock = stubApiFetch(true);
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(profile.name);
    expect(document.title).toBe(CV_TITLE);

    navigateHash("#/panel");

    // Esperar la vista estable del panel (tras sesión + lista) antes de
    // comprobar el h1: el esqueleto de carga también lo renderiza y se sustituye.
    expect(await screen.findByText("Aún no tienes tareas")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: new RegExp(profile.name) })).toBeNull();
    expect(document.title).toBe(PANEL_TITLE);
    expect(screen.getByRole("link", { name: "Volver al CV" })).toHaveAttribute("href", "#/");
    expect(screen.queryByRole("heading", { level: 2, name: "Iniciar sesión" })).toBeNull();

    // El panel autenticado muestra ATS y entrevistas (ahora sí, dentro del panel).
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Coincidencia ATS: Palabras clave con evidencia real",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Preparación de entrevistas: Respuestas listas, basadas en hechos reales",
      }),
    ).toBeInTheDocument();

    expect(requestedPaths(fetchMock)).toEqual(["/api/auth/session", "/api/tasks"]);

    navigateHash("#/");

    expect(
      await screen.findByRole("heading", { level: 1, name: new RegExp(profile.name) }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeNull();
    expect(document.title).toBe(CV_TITLE);
    expect(requestedPaths(fetchMock)).toEqual(["/api/auth/session", "/api/tasks"]);
  });

  it("en #/panel sin sesión muestra el formulario de login y no llama a /api/tasks", async () => {
    const fetchMock = stubApiFetch(false);
    render(<App />);

    navigateHash("#/panel");

    // Esperar el formulario (estado estable tras resolver la sesión) antes de
    // comprobar el h1, que también aparece en el esqueleto de carga.
    const form = await screen.findByRole("form", { name: "Iniciar sesión" });
    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(document.title).toBe(PANEL_TITLE);
    expect(within(form).getByLabelText("Usuario")).toBeInTheDocument();
    expect(within(form).getByLabelText("Contraseña")).toHaveAttribute("type", "password");
    expect(within(form).getByRole("button", { name: "Iniciar sesión" })).toBeInTheDocument();

    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Lista de tareas" })).toBeNull();
    expect(screen.queryByText("Aún no tienes tareas")).toBeNull();
    expect(requestedPaths(fetchMock)).toEqual(["/api/auth/session"]);
  });
});
