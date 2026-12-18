/**
 * Cliente HTTP tipado para la API de tareas (`/api/tasks`).
 * Toda la persistencia del panel pasa por aquí: nunca se usa localStorage.
 */

export type Priority = "alta" | "media" | "baja";

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskCreateInput {
  title: string;
  notes?: string;
  priority?: Priority;
}

export interface TaskUpdateInput {
  title?: string;
  notes?: string;
  priority?: Priority;
  completed?: boolean;
}

export class TasksApiError extends Error {
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(message: string, status: number, details?: Record<string, string>) {
    super(message);
    this.name = "TasksApiError";
    this.status = status;
    this.details = details;
  }
}

export const API_BASE = "/api/tasks";

const CONNECTION_ERROR =
  "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeDetails(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function normalizePriority(value: unknown): Priority {
  return value === "alta" || value === "media" || value === "baja" ? value : "media";
}

/** Normaliza una tarea recibida del servidor con valores por defecto seguros. */
function normalizeTask(value: unknown): Task | null {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  const now = new Date().toISOString();
  const createdAt = typeof value.createdAt === "string" ? value.createdAt : now;
  return {
    id: value.id,
    title: typeof value.title === "string" ? value.title : "",
    notes: typeof value.notes === "string" ? value.notes : "",
    priority: normalizePriority(value.priority),
    completed: typeof value.completed === "boolean" ? value.completed : false,
    createdAt,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : createdAt,
  };
}

function readTask(payload: unknown, context: string): Task {
  if (isRecord(payload)) {
    const candidate = normalizeTask(payload.task ?? payload);
    if (candidate) return candidate;
  }
  throw new TasksApiError(`Respuesta inesperada del servidor al ${context}.`, 0);
}

async function readPayload(response: Response): Promise<unknown> {
  try {
    if (typeof response.text === "function") {
      const raw = await response.text();
      return raw ? (JSON.parse(raw) as unknown) : null;
    }
    if (typeof response.json === "function") {
      return (await response.json()) as unknown;
    }
  } catch {
    return null;
  }
  return null;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers,
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    throw new TasksApiError(CONNECTION_ERROR, 0);
  }

  const payload = await readPayload(response);
  const ok =
    typeof response.ok === "boolean"
      ? response.ok
      : typeof response.status === "number" && response.status >= 200 && response.status < 300;

  if (!ok) {
    const data = isRecord(payload) ? payload : {};
    const message =
      typeof data.error === "string" && data.error.trim().length > 0
        ? data.error
        : `El servidor respondió con un error (${response.status ?? "desconocido"}). Inténtalo de nuevo.`;
    throw new TasksApiError(message, response.status ?? 0, normalizeDetails(data.details));
  }

  return payload as T;
}

/** GET /api/tasks → lista completa de tareas. */
export async function listTasks(): Promise<Task[]> {
  const payload = await request<unknown>(API_BASE, { method: "GET" });
  if (isRecord(payload) && Array.isArray(payload.tasks)) {
    const tasks: Task[] = [];
    for (const item of payload.tasks) {
      const task = normalizeTask(item);
      if (task) tasks.push(task);
    }
    return tasks;
  }
  throw new TasksApiError("Respuesta inesperada del servidor al cargar las tareas.", 0);
}

/** POST /api/tasks → tarea creada. */
export async function createTask(input: TaskCreateInput): Promise<Task> {
  const payload = await request<unknown>(API_BASE, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return readTask(payload, "crear la tarea");
}

/** PATCH /api/tasks/:id → tarea actualizada. */
export async function updateTask(id: string, patch: TaskUpdateInput): Promise<Task> {
  const payload = await request<unknown>(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return readTask(payload, "actualizar la tarea");
}

/** DELETE /api/tasks/:id → tarea eliminada (o null si el servidor responde 204). */
export async function deleteTask(id: string): Promise<Task | null> {
  const payload = await request<unknown>(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (isRecord(payload)) return normalizeTask(payload.task ?? payload);
  return null;
}

/** Extrae un mensaje legible de cualquier error capturado. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof TasksApiError) return error.message;
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return "Ocurrió un error inesperado. Inténtalo de nuevo.";
}
