/**
 * Flujo de autenticación del panel (`#/panel`) con fetch mockeado:
 * login (validación, error de credenciales, éxito) → panel privado → logout,
 * además de carga de sesión, caducidad (401 en tareas) y secciones ATS/entrevista.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";
import { atsMatch, keywords } from "../src/data/cv";
import { interviewQuestions } from "../src/data/interview";

const INVALID_CREDENTIALS =
  "Usuario o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.";
const SESSION_EXPIRED_NOTICE =
  "Tu sesión ha caducado o ya no es válida. Inicia sesión de nuevo para continuar.";

const DEMO_USER = "jeimson";
const DEMO_PASSWORD = "clave-demo-de-prueba";
const CSRF_TOKEN = "csrf-token-de-prueba";

const TEST_SESSION = {
  user: { name: "Jeimson", role: "owner" },
  role: "owner",
  expires: "2027-01-01T00:00:00.000Z",
};

interface AuthCall {
  method: string;
  url: string;
  body: unknown;
}

interface AuthBackendOptions {
  authenticated?: boolean;
  sessionGate?: Promise<void>;
  expireOnTasks?: boolean;
  failSignOut?: boolean;
}

function makeResponse(status: number, payload?: unknown): Response {
  const text = payload === undefined ? "" : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
    json: async () => (text.length > 0 ? (JSON.parse(text) as unknown) : null),
  } as unknown as Response;
}

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function createAuthBackend(options: AuthBackendOptions = {}) {
  let authenticated = options.authenticated ?? false;
  let sessionGate = options.sessionGate;
  let expiredOnce = false;
  const calls: AuthCall[] = [];

  async function fetchImpl(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const raw =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const url = raw.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    const method = (init?.method ?? "GET").toUpperCase();

    let body: unknown;
    if (typeof init?.body === "string" && init.body.length > 0) {
      try {
        body = JSON.parse(init.body) as unknown;
      } catch {
        body = Object.fromEntries(new URLSearchParams(init.body));
      }
    }
    calls.push({ method, url, body });

    if (url === "/api/auth/session" && method === "GET") {
      if (sessionGate) {
        const gate = sessionGate;
        sessionGate = undefined;
        await gate;
      }
      return makeResponse(200, authenticated ? TEST_SESSION : null);
    }

    if (url === "/api/auth/csrf" && method === "GET") {
      return makeResponse(200, { csrfToken: CSRF_TOKEN });
    }

    if (url === "/api/auth/callback/credentials" && method === "POST") {
      const form = (body ?? {}) as Record<string, unknown>;
      const valid =
        form.csrfToken === CSRF_TOKEN &&
        form.username === DEMO_USER &&
        form.password === DEMO_PASSWORD;
      if (valid) authenticated = true;
      // Respuesta real de Auth.js: 302 sin cuerpo; la sesión se verifica luego.
      return makeResponse(302);
    }

    if (url === "/api/auth/signout" && method === "POST") {
      if (options.failSignOut) throw new TypeError("Failed to fetch");
      const form = (body ?? {}) as Record<string, unknown>;
      if (form.csrfToken === CSRF_TOKEN) authenticated = false;
      return makeResponse(200, {});
    }

    if (url === "/api/tasks" && method === "GET") {
      if (!authenticated) return makeResponse(401, { error: "No autorizado" });
      if (options.expireOnTasks && !expiredOnce) {
        expiredOnce = true;
        authenticated = false;
        return makeResponse(401, { error: "No autorizado" });
      }
      return makeResponse(200, { tasks: [] });
    }

    return makeResponse(404, { error: "Ruta no encontrada" });
  }

  return { fetchImpl, calls };
}

type AuthBackend = ReturnType<typeof createAuthBackend>;

function renderPanel(backend: AuthBackend): void {
  vi.stubGlobal("fetch", vi.fn(backend.fetchImpl));
  render(<App />);
}

function callsTo(backend: AuthBackend, url: string): AuthCall[] {
  return backend.calls.filter((call) => call.url === url);
}

beforeEach(() => {
  window.history.replaceState(null, "", "/#/panel");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/#/");
  document.title = "";
});

describe("Autenticación del panel (#/panel)", () => {
  it("muestra el login cuando no hay sesión y valida usuario/contraseña vacíos sin llamar a Auth.js", async () => {
    const user = userEvent.setup();
    const backend = createAuthBackend();
    renderPanel(backend);

    const form = await screen.findByRole("form", { name: "Iniciar sesión" });
    const username = within(form).getByLabelText("Usuario");
    const password = within(form).getByLabelText("Contraseña");
    const submit = within(form).getByRole("button", { name: "Iniciar sesión" });
    expect(password).toHaveAttribute("type", "password");

    // Sin usuario.
    await user.click(submit);
    expect(within(form).getByRole("alert")).toHaveTextContent("Introduce tu usuario.");
    expect(username).toHaveAttribute("aria-invalid", "true");
    await user.type(username, DEMO_USER);
    expect(within(form).queryByRole("alert")).toBeNull();

    // Sin contraseña.
    await user.click(submit);
    expect(within(form).getByRole("alert")).toHaveTextContent("Introduce tu contraseña.");
    expect(password).toHaveAttribute("aria-invalid", "true");

    // Solo se consultó la sesión inicial: ni CSRF, ni callback, ni tareas.
    expect(backend.calls).toEqual([{ method: "GET", url: "/api/auth/session", body: undefined }]);
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
  });

  it("con credenciales incorrectas muestra el error accesible, sigue en el login y permite reintentar", async () => {
    const user = userEvent.setup();
    const backend = createAuthBackend();
    renderPanel(backend);

    const form = await screen.findByRole("form", { name: "Iniciar sesión" });
    await user.type(within(form).getByLabelText("Usuario"), DEMO_USER);
    await user.type(within(form).getByLabelText("Contraseña"), "contrasena-equvocada");
    await user.click(within(form).getByRole("button", { name: "Iniciar sesión" }));

    const alert = await within(form).findByRole("alert");
    expect(alert).toHaveTextContent(INVALID_CREDENTIALS);
    expect(within(form).getByLabelText("Usuario")).toHaveValue(DEMO_USER);
    expect(within(form).getByRole("button", { name: "Iniciar sesión" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
    expect(callsTo(backend, "/api/tasks")).toHaveLength(0);
    expect(callsTo(backend, "/api/auth/callback/credentials")).toHaveLength(1);

    // Reintento con la contraseña correcta.
    const password = within(form).getByLabelText("Contraseña");
    await user.clear(password);
    await user.type(password, DEMO_PASSWORD);
    await user.click(within(form).getByRole("button", { name: "Iniciar sesión" }));

    await screen.findByRole("button", { name: "Cerrar sesión" });
    expect(screen.queryByRole("form", { name: "Iniciar sesión" })).toBeNull();
    expect(await screen.findByText("Aún no tienes tareas")).toBeInTheDocument();
    expect(callsTo(backend, "/api/auth/callback/credentials")).toHaveLength(2);
  });

  it("login correcto → panel con usuario y tres secciones → logout vuelve al login", async () => {
    const user = userEvent.setup();
    const backend = createAuthBackend();
    renderPanel(backend);

    const form = await screen.findByRole("form", { name: "Iniciar sesión" });
    await user.type(within(form).getByLabelText("Usuario"), DEMO_USER);
    await user.type(within(form).getByLabelText("Contraseña"), DEMO_PASSWORD);
    await user.click(within(form).getByRole("button", { name: "Iniciar sesión" }));

    const signOut = await screen.findByRole("button", { name: "Cerrar sesión" });
    expect(signOut).toBeEnabled();
    expect(screen.queryByRole("form", { name: "Iniciar sesión" })).toBeNull();
    // La contraseña no queda en el DOM tras autenticar.
    expect(document.querySelector('input[type="password"]')).toBeNull();

    expect(screen.getByText("Sesión iniciada como")).toBeInTheDocument();
    expect(screen.getByText("Jeimson")).toBeInTheDocument();
    expect(await screen.findByText("Aún no tienes tareas")).toBeInTheDocument();

    const sectionHeadings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.getAttribute("aria-label"));
    expect(sectionHeadings).toEqual([
      "Postulaciones: Gestión de postulaciones",
      "Coincidencia ATS: Palabras clave con evidencia real",
      "Preparación de entrevistas: Respuestas listas, basadas en hechos reales",
    ]);
    expect(callsTo(backend, "/api/tasks")).toHaveLength(1);

    await user.click(signOut);

    await screen.findByRole("form", { name: "Iniciar sesión" });
    expect(screen.getByRole("heading", { level: 2, name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Lista de tareas" })).toBeNull();
    expect(callsTo(backend, "/api/auth/signout")).toHaveLength(1);
    // Tras el logout, /api/auth/session devuelve null (verificado por la UI).
    expect(callsTo(backend, "/api/auth/session").length).toBeGreaterThanOrEqual(3);
  });

  it("muestra el esqueleto mientras se comprueba la sesión inicial", async () => {
    const gate = deferred();
    const backend = createAuthBackend({ sessionGate: gate.promise });
    renderPanel(backend);

    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Comprobando sesión…")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Iniciar sesión" })).toBeNull();

    gate.resolve();

    expect(await screen.findByRole("form", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.queryByText("Comprobando sesión…")).toBeNull();
  });

  it("si /api/tasks responde 401 por sesión caducada vuelve al login con aviso", async () => {
    const backend = createAuthBackend({ authenticated: true, expireOnTasks: true });
    renderPanel(backend);

    expect(await screen.findByText(SESSION_EXPIRED_NOTICE)).toBeInTheDocument();
    expect(await screen.findByRole("form", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
    expect(screen.queryByText("Aún no tienes tareas")).toBeNull();
    expect(callsTo(backend, "/api/tasks")).toHaveLength(1);
  });

  it("el panel autenticado muestra ATS y entrevistas operativas (desplegar y filtrar)", async () => {
    const user = userEvent.setup();
    const backend = createAuthBackend({ authenticated: true });
    renderPanel(backend);

    await screen.findByText("Aún no tienes tareas");

    // 02 · Coincidencia ATS: matriz y palabras clave desde src/data.
    expect(screen.getByText(`${atsMatch.length} coincidencias verificables`)).toBeInTheDocument();
    const keywordsList = screen.getByRole("list", { name: "Palabras clave ATS" });
    expect(within(keywordsList).getAllByRole("listitem")).toHaveLength(keywords.length);
    expect(within(keywordsList).getByText("React")).toBeInTheDocument();

    // 03 · Entrevistas: banco completo, despliegue y filtro por categoría.
    const questionsList = screen.getByRole("list", { name: "Preguntas de entrevista" });
    expect(within(questionsList).getAllByRole("button")).toHaveLength(interviewQuestions.length);

    const firstButton = within(questionsList).getAllByRole("button")[0];
    expect(firstButton).toHaveAttribute("aria-expanded", "false");
    await user.click(firstButton);
    expect(firstButton).toHaveAttribute("aria-expanded", "true");

    const firstQuestion = interviewQuestions[0];
    const region = screen.getByRole("region", {
      name: new RegExp(firstQuestion.question.slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    });
    expect(within(region).getByText(firstQuestion.situation)).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: /Copiar respuesta/ })).toBeInTheDocument();

    const tecnicaCount = interviewQuestions.filter(
      (question) => question.category === "Técnica",
    ).length;
    const filters = within(
      screen.getByRole("group", { name: "Filtrar preguntas por categoría" }),
    );
    const tecnicaFilter = filters.getByRole("button", { name: "Técnica" });
    await user.click(tecnicaFilter);
    expect(tecnicaFilter).toHaveAttribute("aria-pressed", "true");
    expect(within(questionsList).getAllByRole("button")).toHaveLength(tecnicaCount);
    expect(
      screen.getByText(`Mostrando ${tecnicaCount} de ${interviewQuestions.length} preguntas`),
    ).toBeInTheDocument();
  });
});
