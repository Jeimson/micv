/**
 * Persistencia local de tareas en un archivo JSON.
 *
 * - Formato canónico: `{ "tasks": Task[] }`.
 * - Compatibilidad: acepta un array plano como formato legado y lo normaliza.
 * - La primera lectura crea el archivo (y su directorio) con `{ "tasks": [] }`.
 * - Las escrituras son atómicas (temporal en el mismo directorio + rename) y
 *   se serializan por archivo mediante una cola de promesas para evitar carreras
 *   de lectura-modificación-escritura.
 * - Un JSON corrupto o con una estructura inválida lanza `StorageError` y NUNCA
 *   se sobrescribe de forma silenciosa.
 *
 * @module server/storage
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

/** @typedef {"alta" | "media" | "baja"} Priority */

/**
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} title
 * @property {string} notes
 * @property {Priority} priority
 * @property {boolean} completed
 * @property {string} createdAt Fecha ISO 8601.
 * @property {string} updatedAt Fecha ISO 8601.
 */

/**
 * @typedef {Object} TaskDraft
 * @property {string} title
 * @property {string} notes
 * @property {Priority} priority
 */

/**
 * @typedef {Object} TaskPatch
 * @property {string} [title]
 * @property {string} [notes]
 * @property {Priority} [priority]
 * @property {boolean} [completed]
 */

/**
 * @typedef {Object} TaskStore
 * @property {string} dataFile Ruta absoluta del archivo JSON.
 * @property {() => Promise<Task[]>} listTasks Devuelve las tareas ordenadas.
 * @property {(id: string) => Promise<Task | null>} getTask
 * @property {(draft: TaskDraft) => Promise<Task>} createTask
 * @property {(id: string, patch: TaskPatch) => Promise<Task | null>} updateTask
 * @property {(id: string) => Promise<Task | null>} deleteTask
 */

const PRIORITIES = new Set(["alta", "media", "baja"]);
const EPOCH_ISO = new Date(0).toISOString();
const MAX_RENAME_ATTEMPTS = 4;

/**
 * Error controlado de almacenamiento (archivo ilegible, JSON corrupto, etc.).
 * La capa HTTP lo traduce a un 500 genérico sin sobrescribir el archivo.
 */
export class StorageError extends Error {
  /**
   * @param {string} message
   * @param {{ cause?: unknown }} [options]
   */
  constructor(message, options) {
    super(message, options);
    this.name = "StorageError";
    this.code = "STORAGE_ERROR";
  }
}

/**
 * Resuelve la ruta del archivo de datos:
 * `dataFile` explícito > variable de entorno `TASKS_FILE` > `data/tasks.json`
 * relativo al directorio de trabajo actual.
 *
 * @param {string} [dataFile]
 * @returns {string} Ruta absoluta.
 */
export function resolveDataFile(dataFile) {
  const candidate =
    dataFile || process.env.TASKS_FILE || path.resolve(process.cwd(), "data", "tasks.json");
  return path.resolve(candidate);
}

/**
 * Valida y normaliza una tarea leída del archivo. Los campos opcionales que
 * falten (datos legados) reciben valores por defecto; una entrada que no sea
 * un objeto con `id` y `title` válidos se considera archivo corrupto.
 *
 * @param {unknown} raw
 * @param {number} index
 * @returns {Task}
 */
function normalizeTask(raw, index) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new StorageError(`La tarea en la posición ${index} no es un objeto válido`);
  }

  const source = /** @type {Record<string, unknown>} */ (raw);

  let id = null;
  if (typeof source.id === "string" && source.id.length > 0) {
    id = source.id;
  } else if (typeof source.id === "number" && Number.isFinite(source.id)) {
    id = String(source.id);
  }
  if (!id) {
    throw new StorageError(`La tarea en la posición ${index} no tiene un "id" válido`);
  }

  if (typeof source.title !== "string") {
    throw new StorageError(`La tarea "${id}" no tiene un "title" válido`);
  }
  const title = source.title.trim();
  if (title.length === 0) {
    throw new StorageError(`La tarea "${id}" tiene un "title" vacío`);
  }

  const notes = typeof source.notes === "string" ? source.notes : "";
  const priority =
    typeof source.priority === "string" && PRIORITIES.has(source.priority)
      ? /** @type {Priority} */ (source.priority)
      : "media";
  const completed = typeof source.completed === "boolean" ? source.completed : false;

  const createdAt =
    typeof source.createdAt === "string" && source.createdAt.length > 0
      ? source.createdAt
      : EPOCH_ISO;
  const updatedAt =
    typeof source.updatedAt === "string" && source.updatedAt.length > 0
      ? source.updatedAt
      : createdAt;

  return { id, title, notes, priority, completed, createdAt, updatedAt };
}

/**
 * Ordena las tareas para la API: primero pendientes, después por `createdAt`
 * descendente. En caso de empate (mismo milisegundo), la tarea insertada más
 * recientemente (mayor índice en el archivo) va primero. El orden es estable.
 *
 * @param {Task[]} tasks
 * @returns {Task[]}
 */
function sortTasks(tasks) {
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      if (a.task.completed !== b.task.completed) {
        return a.task.completed ? 1 : -1;
      }
      const timeA = Date.parse(a.task.createdAt);
      const timeB = Date.parse(b.task.createdAt);
      const safeA = Number.isNaN(timeA) ? 0 : timeA;
      const safeB = Number.isNaN(timeB) ? 0 : timeB;
      if (safeA !== safeB) return safeB - safeA;
      return b.index - a.index;
    })
    .map(({ task }) => task);
}

/** @param {string} file */
async function renameWithRetry(file, target) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await fs.rename(file, target);
      return;
    } catch (error) {
      const code = /** @type {NodeJS.ErrnoException} */ (error)?.code;
      const retryable = code === "EPERM" || code === "EACCES" || code === "EBUSY";
      if (!retryable || attempt >= MAX_RENAME_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, 15 * attempt));
    }
  }
}

let tempCounter = 0;

/**
 * Escritura atómica: escribe un archivo temporal en el mismo directorio, hace
 * `fsync` y lo renombra sobre el destino. Si algo falla, limpia el temporal.
 *
 * @param {string} file Ruta absoluta del archivo destino.
 * @param {unknown} payload Contenido serializable a JSON.
 * @returns {Promise<void>}
 */
async function atomicWriteJson(file, payload) {
  const dir = path.dirname(file);
  const base = path.basename(file);
  await fs.mkdir(dir, { recursive: true });

  tempCounter = (tempCounter + 1) % Number.MAX_SAFE_INTEGER;
  const unique = `${process.pid}.${Date.now()}.${tempCounter}.${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  const tempFile = path.join(dir, `.${base}.${unique}.tmp`);
  const json = `${JSON.stringify(payload, null, 2)}\n`;

  /** @type {import("node:fs/promises").FileHandle | null} */
  let handle = null;
  try {
    handle = await fs.open(tempFile, "w");
    await handle.writeFile(json, "utf8");
    await handle.sync();
    await handle.close();
    handle = null;
    await renameWithRetry(tempFile, file);
  } catch (error) {
    if (handle) {
      try {
        await handle.close();
      } catch {
        // Ignorar errores al cerrar el temporal.
      }
    }
    try {
      await fs.unlink(tempFile);
    } catch {
      // El temporal puede no existir.
    }
    throw error;
  }
}

/**
 * Lee y valida el archivo de tareas. Si no existe, lo crea vacío.
 *
 * @param {string} file
 * @returns {Promise<{ tasks: Task[] }>}
 */
async function readTasks(file) {
  /** @type {string} */
  let text;
  try {
    text = await fs.readFile(file, "utf8");
  } catch (error) {
    const code = /** @type {NodeJS.ErrnoException} */ (error)?.code;
    if (code === "ENOENT") {
      try {
        await atomicWriteJson(file, { tasks: [] });
      } catch (writeError) {
        throw new StorageError(
          `No se pudo crear el archivo de tareas en "${file}"`,
          { cause: writeError },
        );
      }
      return { tasks: [] };
    }
    throw new StorageError(`No se pudo leer el archivo de tareas en "${file}"`, {
      cause: error,
    });
  }

  const cleanText = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  /** @type {unknown} */
  let parsed;
  try {
    parsed = JSON.parse(cleanText);
  } catch (error) {
    throw new StorageError(
      `El archivo de tareas "${file}" contiene JSON inválido; no se modificará`,
      { cause: error },
    );
  }

  /** @type {unknown[]} */
  let rawTasks;
  if (Array.isArray(parsed)) {
    // Formato legado: array plano de tareas.
    rawTasks = parsed;
  } else if (
    parsed !== null &&
    typeof parsed === "object" &&
    Array.isArray(/** @type {Record<string, unknown>} */ (parsed).tasks)
  ) {
    rawTasks = /** @type {{ tasks: unknown[] }} */ (parsed).tasks;
  } else {
    throw new StorageError(
      `El archivo de tareas "${file}" no tiene el formato esperado { "tasks": [...] }`,
    );
  }

  return { tasks: rawTasks.map((raw, index) => normalizeTask(raw, index)) };
}

/**
 * Serializa una escritura completa `{ tasks }` de forma atómica.
 *
 * @param {string} file
 * @param {Task[]} tasks
 * @returns {Promise<void>}
 */
async function writeTasks(file, tasks) {
  await atomicWriteJson(file, { tasks });
}

/**
 * Cola de operaciones por archivo. Cada entrada de la cola espera a que termine
 * la anterior (aunque haya fallado) y el resultado/error se propaga solo a quien
 * lanzó la operación.
 *
 * @type {Map<string, Promise<void>>}
 */
const queues = new Map();

/**
 * @template T
 * @param {string} key
 * @param {() => Promise<T>} operation
 * @returns {Promise<T>}
 */
function enqueue(key, operation) {
  const previous = queues.get(key) ?? Promise.resolve();
  const result = previous.then(() => operation());
  /** @type {Promise<void>} */
  const tail = result.then(
    () => undefined,
    () => undefined,
  );
  queues.set(key, tail);
  void tail.then(() => {
    if (queues.get(key) === tail) queues.delete(key);
  });
  return result;
}

/**
 * Crea un almacén de tareas respaldado por un archivo JSON.
 *
 * Todas las operaciones (lecturas incluidas) pasan por una cola serializada por
 * archivo: así una lectura nunca observa un estado intermedio y dos escrituras
 * concurrentes no se pisan entre sí.
 *
 * @param {{ dataFile?: string }} [options]
 * @returns {TaskStore}
 */
export function createTaskStore({ dataFile } = {}) {
  const file = resolveDataFile(dataFile);

  let lastIssuedMs = 0;

  /**
   * Reloj monotónico en milisegundos para `createdAt`/`updatedAt`: garantiza
   * que dos operaciones consecutivas nunca compartan timestamp exacto y que
   * `updatedAt` sea siempre posterior al valor previo de la tarea.
   *
   * @param {string} [previousIso]
   * @returns {string}
   */
  function nextIsoTimestamp(previousIso) {
    let ms = Date.now();
    if (ms <= lastIssuedMs) ms = lastIssuedMs + 1;
    if (typeof previousIso === "string") {
      const previousMs = Date.parse(previousIso);
      if (Number.isFinite(previousMs) && ms <= previousMs) ms = previousMs + 1;
    }
    lastIssuedMs = ms;
    return new Date(ms).toISOString();
  }

  return {
    dataFile: file,

    listTasks() {
      return enqueue(file, async () => {
        const { tasks } = await readTasks(file);
        return sortTasks(tasks);
      });
    },

    getTask(id) {
      return enqueue(file, async () => {
        const { tasks } = await readTasks(file);
        return tasks.find((task) => task.id === id) ?? null;
      });
    },

    createTask(draft) {
      return enqueue(file, async () => {
        const { tasks } = await readTasks(file);
        const timestamp = nextIsoTimestamp();
        /** @type {Task} */
        const task = {
          id: randomUUID(),
          title: draft.title,
          notes: draft.notes ?? "",
          priority: draft.priority ?? "media",
          completed: false,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        tasks.push(task);
        await writeTasks(file, tasks);
        return task;
      });
    },

    updateTask(id, patch) {
      return enqueue(file, async () => {
        const { tasks } = await readTasks(file);
        const index = tasks.findIndex((task) => task.id === id);
        if (index === -1) return null;

        const current = tasks[index];
        /** @type {Task} */
        const updated = {
          ...current,
          ...patch,
          id: current.id,
          createdAt: current.createdAt,
          updatedAt: nextIsoTimestamp(current.updatedAt),
        };
        tasks[index] = updated;
        await writeTasks(file, tasks);
        return updated;
      });
    },

    deleteTask(id) {
      return enqueue(file, async () => {
        const { tasks } = await readTasks(file);
        const index = tasks.findIndex((task) => task.id === id);
        if (index === -1) return null;
        const [removed] = tasks.splice(index, 1);
        await writeTasks(file, tasks);
        return removed;
      });
    },
  };
}
