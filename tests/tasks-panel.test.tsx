/**
 * Pruebas de integración del panel de tareas (`#/panel`) en jsdom.
 *
 * Se renderiza `App` con `window.location.hash = "#/panel"` y se mockea
 * `globalThis.fetch` con un backend en memoria que respeta el contrato real
 * de `/api/tasks` (mismos códigos, formas y validaciones esenciales).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";
import type { Priority, Task } from "../src/lib/tasksApi";

const CONNECTION_ERROR =
  "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const SIGNOUT_ERROR = "No se pudo cerrar la sesión. Inténtalo de nuevo.";

interface BackendCall {
  method: string;
  url: string;
  body: unknown;
}

interface BackendControls {
  failListOnce: boolean;
  failCreate: boolean;
  failPatch: boolean;
  failDelete: boolean;
  failSignOut: boolean;
  failSignOutAfterEnding: boolean;
  failSessionAfterSignOut: boolean;
}

interface BackendOptions {
  tasks?: Task[];
  listGate?: Promise<void>;
  authenticated?: boolean;
  controls?: Partial<BackendControls>;
}

const TEST_SESSION = {
  user: { name: "Jeimson", role: "owner" },
  role: "owner",
  expires: "2027-01-01T00:00:00.000Z",
};

function makeTask(overrides: Partial<Task> & { id: string; title: string }): Task {
  const createdAt = overrides.createdAt ?? "2026-12-01T09:00:00.000Z";
  return {
    id: overrides.id,
    title: overrides.title,
    notes: overrides.notes ?? "",
    priority: overrides.priority ?? "media",
    completed: overrides.completed ?? false,
    createdAt,
    updatedAt: overrides.updatedAt ?? createdAt,
  };
}

function makeResponse(status: number, payload: unknown): Response {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
    json: async () => (body.length > 0 ? (JSON.parse(body) as unknown) : null),
  } as unknown as Response;
}

function isPriority(value: unknown): value is Priority {
  return value === "alta" || value === "media" || value === "baja";
}

function createBackend(options: BackendOptions = {}) {
  const tasks: Task[] = (options.tasks ?? []).map((task) => ({ ...task }));
  const calls: BackendCall[] = [];
  let authenticated = options.authenticated ?? true;
  const controls: BackendControls = {
    failListOnce: false,
    failCreate: false,
    failPatch: false,
    failDelete: false,
    failSignOut: false,
    failSignOutAfterEnding: false,
    failSessionAfterSignOut: false,
    ...options.controls,
  };

  let idCounter = 0;
  let clock = 0;
  const baseTime = Date.parse("2026-12-10T10:00:00.000Z");

  function nextTimestamp(): string {
    clock += 1;
    return new Date(baseTime + clock * 1000).toISOString();
  }

  async function fetchImpl(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const url = rawUrl.replace(/^https?:\/\/[^/]+/, "");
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

    // --- Auth.js (mock fiel al contrato de /api/auth/*) ---
    if (url === "/api/auth/session" && method === "GET") {
      if (controls.failSessionAfterSignOut && !authenticated) {
        controls.failSessionAfterSignOut = false;
        throw new TypeError("Failed to fetch");
      }
      return makeResponse(200, authenticated ? TEST_SESSION : null);
    }

    if (url === "/api/auth/csrf" && method === "GET") {
      return makeResponse(200, { csrfToken: "csrf-token-de-prueba" });
    }

    if (url === "/api/auth/signout" && method === "POST") {
      if (controls.failSignOut) {
        controls.failSignOut = false;
        throw new TypeError("Failed to fetch");
      }
      if (controls.failSignOutAfterEnding) {
        // Simula que el servidor ya invalidó la sesión pero la respuesta falla
        // en el navegador (p. ej., el redirect acaba en 404/405 o error de red).
        controls.failSignOutAfterEnding = false;
        authenticated = false;
        throw new TypeError("Failed to fetch");
      }
      authenticated = false;
      return makeResponse(200, {});
    }

    if (url === "/api/auth/callback/credentials" && method === "POST") {
      const form = (body ?? {}) as Record<string, unknown>;
      const ok =
        form.username === "jeimson" &&
        typeof form.password === "string" &&
        form.password.length > 0 &&
        form.csrfToken === "csrf-token-de-prueba";
      if (!ok) {
        return makeResponse(302, undefined);
      }
      authenticated = true;
      return makeResponse(302, undefined);
    }

    // --- API de tareas (exige sesión) ---
    if (url === "/api/tasks" || url.startsWith("/api/tasks/")) {
      if (!authenticated) return makeResponse(401, { error: "No autorizado" });
    }

    if (url === "/api/tasks") {
      if (method === "GET") {
        if (options.listGate) await options.listGate;
        if (controls.failListOnce) {
          controls.failListOnce = false;
          throw new TypeError("Failed to fetch");
        }
        return makeResponse(200, { tasks: tasks.map((task) => ({ ...task })) });
      }

      if (method === "POST") {
        if (controls.failCreate) {
          controls.failCreate = false;
          throw new TypeError("Failed to fetch");
        }
        const payload = (body ?? {}) as Record<string, unknown>;
        const title = typeof payload.title === "string" ? payload.title.trim() : "";
        if (title.length === 0) {
          return makeResponse(400, {
            error: "Datos inválidos",
            details: { title: "El título no puede estar vacío" },
          });
        }
        const notes = typeof payload.notes === "string" ? payload.notes.trim() : "";
        const priority: Priority = isPriority(payload.priority) ? payload.priority : "media";
        const timestamp = nextTimestamp();
        idCounter += 1;
        const task: Task = {
          id: `task-${idCounter}`,
          title,
          notes,
          priority,
          completed: false,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        tasks.push(task);
        return makeResponse(201, { task: { ...task } });
      }
    }

    if (url.startsWith("/api/tasks/")) {
      const id = decodeURIComponent(url.slice("/api/tasks/".length));
      const index = tasks.findIndex((task) => task.id === id);
      if (index === -1) return makeResponse(404, { error: "Tarea no encontrada" });

      if (method === "PATCH") {
        if (controls.failPatch) {
          controls.failPatch = false;
          throw new TypeError("Failed to fetch");
        }
        const patch = (body ?? {}) as Record<string, unknown>;
        const current = tasks[index];
        const next: Task = { ...current };
        if (typeof patch.title === "string") {
          const title = patch.title.trim();
          if (title.length === 0) {
            return makeResponse(400, {
              error: "Datos inválidos",
              details: { title: "El título no puede estar vacío" },
            });
          }
          next.title = title;
        }
        if (typeof patch.notes === "string") next.notes = patch.notes.trim();
        if (isPriority(patch.priority)) next.priority = patch.priority;
        if (typeof patch.completed === "boolean") next.completed = patch.completed;
        next.updatedAt = nextTimestamp();
        tasks[index] = next;
        return makeResponse(200, { task: { ...next } });
      }

      if (method === "DELETE") {
        if (controls.failDelete) {
          controls.failDelete = false;
          throw new TypeError("Failed to fetch");
        }
        const [removed] = tasks.splice(index, 1);
        return makeResponse(200, { task: { ...removed } });
      }
    }

    return makeResponse(404, { error: "Ruta no encontrada" });
  }

  return { fetchImpl, calls, tasks, controls };
}

type Backend = ReturnType<typeof createBackend>;

function renderPanel(backend: Backend): void {
  vi.stubGlobal("fetch", vi.fn(backend.fetchImpl));
  render(<App />);
}

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function taskCalls(backend: Backend, method?: string): BackendCall[] {
  return backend.calls.filter(
    (call) =>
      (call.url === "/api/tasks" || call.url.startsWith("/api/tasks/")) &&
      (method === undefined || call.method === method),
  );
}

function patchCalls(backend: Backend): BackendCall[] {
  return taskCalls(backend, "PATCH");
}

/** Grupo de filtros de tareas (evita colisión con el filtro «Todas» de entrevistas). */
function taskFilters() {
  return within(screen.getByRole("group", { name: "Filtrar tareas" }));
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

describe("Panel de tareas (#/panel)", () => {
  it("muestra el estado de carga y luego lista las tareas ordenadas (pendientes primero)", async () => {
    const gate = deferred();
    const backend = createBackend({
      listGate: gate.promise,
      tasks: [
        makeTask({
          id: "t-completed",
          title: "Tarea completada vieja",
          completed: true,
          createdAt: "2026-12-01T09:00:00.000Z",
        }),
        makeTask({
          id: "t-pending-old",
          title: "Tarea pendiente antigua",
          createdAt: "2026-12-02T09:00:00.000Z",
        }),
        makeTask({
          id: "t-pending-new",
          title: "Tarea pendiente nueva",
          createdAt: "2026-12-03T09:00:00.000Z",
        }),
      ],
    });

    renderPanel(backend);

    // 1) Mientras se comprueba la sesión: esqueleto del panel.
    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Comprobando sesión…")).toBeInTheDocument();

    // 2) Con sesión, el panel de tareas muestra su estado de carga.
    expect(await screen.findByText("Cargando tareas…")).toBeInTheDocument();

    gate.resolve();

    const list = await screen.findByRole("list", { name: "Lista de tareas" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    const titles = within(list)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(titles).toEqual([
      "Tarea pendiente nueva",
      "Tarea pendiente antigua",
      "Tarea completada vieja",
    ]);

    expect(screen.getByText("2 pendientes · 1 completadas · 3 en total")).toBeInTheDocument();
    expect(taskFilters().getByRole("button", { name: "Todas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(taskCalls(backend, "GET")).toHaveLength(1);
  });

  it("crea una tarea con título, notas y prioridad y la muestra en la lista", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-1", title: "Tarea existente" })],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Tarea existente" });

    await user.type(screen.getByLabelText("Título"), "Enviar postulación");
    await user.type(screen.getByLabelText("Notas (opcional)"), "Adjuntar CV");
    await user.click(screen.getByRole("radio", { name: "Alta" }));
    await user.click(screen.getByRole("button", { name: "Agregar tarea" }));

    const newHeading = await screen.findByRole("heading", {
      level: 3,
      name: "Enviar postulación",
    });
    expect(newHeading).toBeInTheDocument();
    expect(screen.getByText("Adjuntar CV")).toBeInTheDocument();
    expect(screen.getByText("Prioridad alta")).toBeInTheDocument();
    expect(screen.getByText("2 pendientes · 0 completadas · 2 en total")).toBeInTheDocument();

    const postCalls = taskCalls(backend, "POST");
    expect(postCalls).toHaveLength(1);
    expect(postCalls[0]?.body).toEqual({
      title: "Enviar postulación",
      notes: "Adjuntar CV",
      priority: "alta",
    });

    // El formulario se limpia y vuelve a la prioridad por defecto.
    expect(screen.getByLabelText("Título")).toHaveValue("");
    expect(screen.getByLabelText("Notas (opcional)")).toHaveValue("");
    expect(screen.getByRole("radio", { name: "Media" })).toBeChecked();
  });

  it("valida en cliente el título vacío o solo con espacios sin llamar a la API", async () => {
    const user = userEvent.setup();
    const backend = createBackend();
    renderPanel(backend);

    await screen.findByText("Aún no tienes tareas");

    const titleInput = screen.getByLabelText("Título");
    await user.click(screen.getByRole("button", { name: "Agregar tarea" }));

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("El título es obligatorio.");
    expect(titleInput).toHaveAttribute("aria-invalid", "true");
    const describedBy = titleInput.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy as string)).toHaveTextContent(
      "El título es obligatorio.",
    );

    await user.type(titleInput, "    ");
    await user.click(screen.getByRole("button", { name: "Agregar tarea" }));
    expect(screen.getByRole("alert")).toHaveTextContent("El título es obligatorio.");
    expect(taskCalls(backend, "POST")).toHaveLength(0);

    // Al corregir el valor, el error desaparece y la creación funciona.
    await user.clear(titleInput);
    await user.type(titleInput, "Tarea válida");
    expect(screen.queryByText("El título es obligatorio.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Agregar tarea" }));
    await screen.findByRole("heading", { level: 3, name: "Tarea válida" });
    expect(taskCalls(backend, "POST")).toHaveLength(1);
  });

  it("muestra el error del formulario si la creación falla por red y conserva lo escrito", async () => {
    const user = userEvent.setup();
    const backend = createBackend({ controls: { failCreate: true } });
    renderPanel(backend);

    await screen.findByText("Aún no tienes tareas");

    await user.type(screen.getByLabelText("Título"), "No se guardará");
    await user.click(screen.getByRole("button", { name: "Agregar tarea" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(CONNECTION_ERROR);
    expect(screen.queryByRole("heading", { level: 3, name: "No se guardará" })).toBeNull();
    expect(screen.getByLabelText("Título")).toHaveValue("No se guardará");
    expect(screen.getByRole("button", { name: "Agregar tarea" })).toBeEnabled();
    expect(backend.tasks).toHaveLength(0);
  });

  it("completa y reabre una tarea con el checkbox (toggle) reflejando el PATCH", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [
        makeTask({ id: "t-toggle", title: "Revisar propuesta" }),
        makeTask({ id: "t-other", title: "Otra tarea" }),
      ],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Revisar propuesta" });

    const checkbox = screen.getByRole("checkbox", { name: "Completar tarea: Revisar propuesta" });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeEnabled();

    await user.click(checkbox);

    await waitFor(() => {
      expect(patchCalls(backend)).toHaveLength(1);
    });
    expect(patchCalls(backend)[0]?.body).toEqual({ completed: true });
    expect(patchCalls(backend)[0]?.url).toBe("/api/tasks/t-toggle");

    const completedCheckbox = await screen.findByRole("checkbox", {
      name: "Marcar como pendiente: Revisar propuesta",
    });
    await waitFor(() => {
      expect(completedCheckbox).toBeChecked();
      expect(completedCheckbox).toBeEnabled();
    });
    expect(screen.getByText("Completada")).toBeInTheDocument();
    expect(screen.getByText("1 pendientes · 1 completadas · 2 en total")).toBeInTheDocument();

    await user.click(completedCheckbox);
    await waitFor(() => {
      expect(patchCalls(backend)).toHaveLength(2);
    });
    expect(patchCalls(backend)[1]?.body).toEqual({ completed: false });

    const reopened = await screen.findByRole("checkbox", {
      name: "Completar tarea: Revisar propuesta",
    });
    await waitFor(() => {
      expect(reopened).not.toBeChecked();
      expect(reopened).toBeEnabled();
    });
    expect(screen.getByText("2 pendientes · 0 completadas · 2 en total")).toBeInTheDocument();
  });

  it("edita una tarea en línea (título, notas y prioridad) y cierra el formulario", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [
        makeTask({
          id: "t-edit",
          title: "Borrador",
          notes: "Notas viejas",
          priority: "media",
        }),
      ],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Borrador" });
    await user.click(screen.getByRole("button", { name: "Editar tarea: Borrador" }));

    const form = screen.getByRole("form", { name: "Editar tarea: Borrador" });
    expect(within(form).getByLabelText("Editar título")).toHaveValue("Borrador");
    expect(within(form).getByLabelText("Editar notas")).toHaveValue("Notas viejas");
    expect(within(form).getByLabelText("Editar prioridad")).toHaveValue("media");

    const titleInput = within(form).getByLabelText("Editar título");
    await user.clear(titleInput);
    await user.type(titleInput, "Propuesta final");

    const notesInput = within(form).getByLabelText("Editar notas");
    await user.clear(notesInput);
    await user.type(notesInput, "Notas nuevas");

    await user.selectOptions(within(form).getByLabelText("Editar prioridad"), "alta");
    await user.click(within(form).getByRole("button", { name: "Guardar cambios" }));

    await screen.findByRole("heading", { level: 3, name: "Propuesta final" });
    expect(screen.queryByRole("form", { name: "Editar tarea: Borrador" })).toBeNull();
    expect(screen.getByText("Notas nuevas")).toBeInTheDocument();
    expect(screen.getByText("Prioridad alta")).toBeInTheDocument();

    await waitFor(() => {
      expect(patchCalls(backend)).toHaveLength(1);
    });
    expect(patchCalls(backend)[0]?.url).toBe("/api/tasks/t-edit");
    expect(patchCalls(backend)[0]?.body).toEqual({
      title: "Propuesta final",
      notes: "Notas nuevas",
      priority: "alta",
    });
  });

  it("valida el título vacío al editar y permite cancelar sin cambios", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-edit", title: "Original" })],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Original" });
    await user.click(screen.getByRole("button", { name: "Editar tarea: Original" }));

    const form = screen.getByRole("form", { name: "Editar tarea: Original" });
    const titleInput = within(form).getByLabelText("Editar título");
    await user.clear(titleInput);
    await user.click(within(form).getByRole("button", { name: "Guardar cambios" }));

    expect(within(form).getByRole("alert")).toHaveTextContent("El título es obligatorio.");
    expect(titleInput).toHaveAttribute("aria-invalid", "true");
    expect(patchCalls(backend)).toHaveLength(0);
    expect(screen.getByRole("form", { name: "Editar tarea: Original" })).toBeInTheDocument();

    await user.click(within(form).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("form", { name: "Editar tarea: Original" })).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Original" })).toBeInTheDocument();
    expect(backend.calls.filter((call) => call.method === "PATCH")).toHaveLength(0);
  });

  it("elimina una tarea con confirmación en dos pasos y permite cancelar", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [
        makeTask({ id: "t-del", title: "Tarea a eliminar" }),
        makeTask({ id: "t-keep", title: "Tarea que se queda" }),
      ],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Tarea a eliminar" });

    await user.click(screen.getByRole("button", { name: "Eliminar tarea: Tarea a eliminar" }));
    let group = screen.getByRole("group", {
      name: "Confirmar eliminación de la tarea: Tarea a eliminar",
    });
    expect(within(group).getByText("¿Eliminar esta tarea?")).toBeInTheDocument();
    expect(backend.calls.filter((call) => call.method === "DELETE")).toHaveLength(0);

    // Cancelar no elimina nada.
    await user.click(within(group).getByRole("button", { name: "Cancelar" }));
    expect(
      screen.queryByRole("group", {
        name: "Confirmar eliminación de la tarea: Tarea a eliminar",
      }),
    ).toBeNull();
    expect(screen.getByRole("heading", { level: 3, name: "Tarea a eliminar" })).toBeInTheDocument();
    expect(backend.calls.filter((call) => call.method === "DELETE")).toHaveLength(0);

    // Confirmar en dos pasos.
    await user.click(screen.getByRole("button", { name: "Eliminar tarea: Tarea a eliminar" }));
    group = screen.getByRole("group", {
      name: "Confirmar eliminación de la tarea: Tarea a eliminar",
    });
    await user.click(within(group).getByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() => {
      expect(backend.calls.filter((call) => call.method === "DELETE")).toHaveLength(1);
    });
    expect(backend.calls.find((call) => call.method === "DELETE")?.url).toBe("/api/tasks/t-del");
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { level: 3, name: "Tarea a eliminar" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { level: 3, name: "Tarea que se queda" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 pendientes · 0 completadas · 1 en total")).toBeInTheDocument();
  });

  it("filtra por Todas, Pendientes y Completadas", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [
        makeTask({
          id: "t-pending",
          title: "Pendiente única",
          completed: false,
          createdAt: "2026-12-02T09:00:00.000Z",
        }),
        makeTask({
          id: "t-done",
          title: "Completada única",
          completed: true,
          createdAt: "2026-12-01T09:00:00.000Z",
        }),
      ],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Pendiente única" });
    expect(screen.getByRole("heading", { level: 3, name: "Completada única" })).toBeInTheDocument();

    const pendingFilter = taskFilters().getByRole("button", { name: "Pendientes" });
    await user.click(pendingFilter);
    expect(pendingFilter).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 3, name: "Pendiente única" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Completada única" })).toBeNull();

    const completedFilter = taskFilters().getByRole("button", { name: "Completadas" });
    await user.click(completedFilter);
    expect(completedFilter).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 3, name: "Completada única" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Pendiente única" })).toBeNull();

    const allFilter = taskFilters().getByRole("button", { name: "Todas" });
    await user.click(allFilter);
    expect(allFilter).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 3, name: "Pendiente única" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Completada única" })).toBeInTheDocument();
  });

  it("muestra el estado vacío inicial cuando no hay tareas", async () => {
    const backend = createBackend();
    renderPanel(backend);

    expect(await screen.findByText("Aún no tienes tareas")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Lista de tareas" })).toBeNull();
    expect(screen.getByText("0 pendientes · 0 completadas · 0 en total")).toBeInTheDocument();
  });

  it("muestra el estado vacío de un filtro sin resultados y permite volver a Todas", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-only", title: "Solo pendiente" })],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Solo pendiente" });

    await user.click(taskFilters().getByRole("button", { name: "Completadas" }));
    expect(
      screen.getByRole("heading", { level: 3, name: "Aún no hay tareas completadas" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Solo pendiente" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Ver todas las tareas" }));
    expect(taskFilters().getByRole("button", { name: "Todas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("heading", { level: 3, name: "Solo pendiente" })).toBeInTheDocument();
  });

  it("muestra el error de red al cargar y permite reintentar", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      controls: { failListOnce: true },
      tasks: [makeTask({ id: "t-retry", title: "Tarea tras reintento" })],
    });
    renderPanel(backend);

    const alert = await screen.findByRole("alert");
    expect(
      within(alert).getByRole("heading", { level: 3, name: "No se pudieron cargar las tareas" }),
    ).toBeInTheDocument();
    expect(within(alert).getByText(CONNECTION_ERROR)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Tarea tras reintento" })).toBeNull();
    expect(taskCalls(backend, "GET")).toHaveLength(1);

    await user.click(within(alert).getByRole("button", { name: "Reintentar" }));

    expect(
      await screen.findByRole("heading", { level: 3, name: "Tarea tras reintento" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(taskCalls(backend, "GET")).toHaveLength(2);
  });

  it("muestra usuario, las tres secciones 01/02/03 en orden y «Cerrar sesión» vuelve al login", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-1", title: "Tarea inicial" })],
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Tarea inicial" });

    expect(screen.getByText("Sesión iniciada como")).toBeInTheDocument();
    expect(screen.getByText("Jeimson")).toBeInTheDocument();

    const sectionHeadings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.getAttribute("aria-label"));
    expect(sectionHeadings).toEqual([
      "Postulaciones: Gestión de postulaciones",
      "Coincidencia ATS: Palabras clave con evidencia real",
      "Preparación de entrevistas: Respuestas listas, basadas en hechos reales",
    ]);
    const postulaciones = document.getElementById("postulaciones");
    const ats = document.getElementById("coincidencia-ats");
    const entrevista = document.getElementById("entrevista");
    expect(postulaciones).not.toBeNull();
    expect(ats).not.toBeNull();
    expect(entrevista).not.toBeNull();
    expect(within(postulaciones as HTMLElement).getAllByText("01").length).toBeGreaterThan(0);
    expect(within(ats as HTMLElement).getAllByText("02").length).toBeGreaterThan(0);
    expect(within(entrevista as HTMLElement).getAllByText("03").length).toBeGreaterThan(0);
    expect(screen.getByRole("list", { name: "Preguntas de entrevista" })).toBeInTheDocument();

    const signOutButton = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(signOutButton).toBeEnabled();
    await user.click(signOutButton);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Iniciar sesión" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Usuario")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Lista de tareas" })).toBeNull();

    const signOutCalls = backend.calls.filter(
      (call) => call.method === "POST" && call.url === "/api/auth/signout",
    );
    expect(signOutCalls).toHaveLength(1);
    expect(taskCalls(backend, "GET")).toHaveLength(1);
  });

  it("muestra error accesible si no se puede verificar el cierre de sesión y conserva el panel", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-1", title: "Tarea visible" })],
      controls: { failSignOut: true },
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Tarea visible" });

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(SIGNOUT_ERROR);
    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Tarea visible" })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: "Cerrar aviso de sesión" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("considera exitoso el cierre si el POST falla pero la sesión ya no está activa", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-1", title: "Tarea visible" })],
      controls: { failSignOutAfterEnding: true },
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Tarea visible" });

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByRole("form", { name: "Iniciar sesión" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Lista de tareas" })).toBeNull();

    // El POST de logout se intentó una vez y luego se verificó la sesión real.
    expect(
      backend.calls.filter(
        (call) => call.method === "POST" && call.url === "/api/auth/signout",
      ),
    ).toHaveLength(1);
    expect(
      backend.calls.filter(
        (call) => call.method === "GET" && call.url === "/api/auth/session",
      ).length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("muestra error de cierre si no se puede verificar la sesión por red tras el logout", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-1", title: "Tarea visible" })],
      controls: { failSessionAfterSignOut: true },
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Tarea visible" });

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(SIGNOUT_ERROR);
    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de postulaciones" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Tarea visible" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Iniciar sesión" })).toBeNull();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeEnabled();
    });
  });

  it("escapa el HTML de título y notas sin inyectar markup (XSS)", async () => {
    const title = '<img src=x onerror="alert(1)"> Título';
    const notes = '<script>alert("xss")</script>';
    const backend = createBackend({
      tasks: [makeTask({ id: "t-xss", title, notes })],
    });
    renderPanel(backend);

    const heading = await screen.findByRole("heading", { level: 3, name: title });
    expect(heading).toBeInTheDocument();
    expect(heading.querySelector("img")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();

    const main = screen.getByRole("main");
    expect(within(main).getByText(notes)).toBeInTheDocument();
    expect(main.querySelector("script")).toBeNull();
  });

  it("revierte el toggle optimista y muestra un error de acción si el PATCH falla", async () => {
    const user = userEvent.setup();
    const backend = createBackend({
      tasks: [makeTask({ id: "t-fail", title: "Revisar" })],
      controls: { failPatch: true },
    });
    renderPanel(backend);

    await screen.findByRole("heading", { level: 3, name: "Revisar" });

    await user.click(screen.getByRole("checkbox", { name: "Completar tarea: Revisar" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo completar la tarea «Revisar»");
    expect(alert).toHaveTextContent(CONNECTION_ERROR);

    const checkbox = screen.getByRole("checkbox", { name: "Completar tarea: Revisar" });
    await waitFor(() => {
      expect(checkbox).not.toBeChecked();
      expect(checkbox).toBeEnabled();
    });
    expect(screen.queryByText("Completada")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Cerrar mensaje de error" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
