/**
 * API REST de tareas + servidor de producción (estáticos + fallback SPA).
 *
 * Exporta:
 * - `createApiHandler({ dataFile, publicDir })`: handler `(req, res)` para rutas
 *   cuyo `req.url` empieza por `/api` (path completo, con o sin query string).
 * - `createAppServer({ dataFile, publicDir })`: `http.Server` que enruta `/api/*`
 *   al handler anterior, sirve `publicDir` (por defecto `dist/`) y aplica
 *   fallback SPA a `index.html`.
 *
 * Sin dependencias externas: solo módulos nativos de Node.js.
 *
 * @module server/app
 */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";

import { createTaskStore, StorageError } from "./storage.mjs";
import { createAuthHandler, getAuthSession } from "./auth.mjs";

export { createAuthHandler };

/** @typedef {import("node:http").IncomingMessage} IncomingMessage */
/** @typedef {import("node:http").ServerResponse} ServerResponse */
/** @typedef {"alta" | "media" | "baja"} Priority */

/**
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} title
 * @property {string} notes
 * @property {Priority} priority
 * @property {boolean} completed
 * @property {string} createdAt
 * @property {string} updatedAt
 */

const JSON_CONTENT_TYPE = "application/json; charset=utf-8";
const MAX_BODY_BYTES = 100 * 1024; // 100 KB
const MAX_TITLE_LENGTH = 120;
const MAX_NOTES_LENGTH = 500;
const PRIORITIES = Object.freeze(["alta", "media", "baja"]);

const ALLOW_COLLECTION = "GET, POST, OPTIONS";
const ALLOW_ITEM = "GET, PATCH, DELETE, OPTIONS";
const ALLOW_ANY = "GET, POST, PATCH, DELETE, OPTIONS";

const MIME_TYPES = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".cjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".eot": "application/vnd.ms-fontobject",
  ".pdf": "application/pdf",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
});

/** Error HTTP controlado que la capa API traduce a una respuesta JSON. */
class HttpError extends Error {
  /**
   * @param {number} status
   * @param {Record<string, unknown>} payload
   * @param {Record<string, string>} [headers]
   */
  constructor(status, payload, headers = {}) {
    super(typeof payload.error === "string" ? payload.error : `HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.payload = payload;
    this.headers = headers;
  }
}

// ---------------------------------------------------------------------------
// Utilidades HTTP
// ---------------------------------------------------------------------------

/**
 * Envía una respuesta JSON con `Cache-Control: no-store`.
 *
 * @param {ServerResponse} res
 * @param {number} status
 * @param {unknown} payload
 * @param {Record<string, string>} [headers]
 */
function sendJson(res, status, payload, headers = {}) {
  if (res.headersSent) {
    if (!res.writableEnded) res.end();
    return;
  }
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", JSON_CONTENT_TYPE);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Length", Buffer.byteLength(body, "utf8"));
  for (const [name, value] of Object.entries(headers)) {
    res.setHeader(name, value);
  }
  res.end(body);
}

/**
 * Envía una respuesta 204 sin cuerpo (usada por `OPTIONS`).
 *
 * @param {ServerResponse} res
 * @param {Record<string, string>} [headers]
 */
function sendNoContent(res, headers = {}) {
  if (res.headersSent) {
    if (!res.writableEnded) res.end();
    return;
  }
  res.statusCode = 204;
  res.setHeader("Content-Type", JSON_CONTENT_TYPE);
  res.setHeader("Cache-Control", "no-store");
  for (const [name, value] of Object.entries(headers)) {
    res.setHeader(name, value);
  }
  res.end();
}

/**
 * Envía texto plano (solo para respuestas del servidor estático).
 *
 * @param {ServerResponse} res
 * @param {number} status
 * @param {string} text
 */
function sendText(res, status, text) {
  if (res.headersSent) {
    if (!res.writableEnded) res.end();
    return;
  }
  const body = Buffer.from(text, "utf8");
  res.statusCode = status;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Length", body.length);
  res.end(body);
}

/**
 * @param {ServerResponse} res
 * @param {number} status
 * @param {Buffer} buffer
 * @param {string} contentType
 * @param {boolean} headOnly
 * @param {Record<string, string>} [headers]
 */
function sendBuffer(res, status, buffer, contentType, headOnly, headers = {}) {
  if (res.headersSent) {
    if (!res.writableEnded) res.end();
    return;
  }
  res.statusCode = status;
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Length", buffer.length);
  for (const [name, value] of Object.entries(headers)) {
    res.setHeader(name, value);
  }
  if (headOnly) {
    res.end();
  } else {
    res.end(buffer);
  }
}

// ---------------------------------------------------------------------------
// Parseo de URL y cuerpo
// ---------------------------------------------------------------------------

/**
 * Parsea `req.url` (path completo, con o sin query string).
 *
 * @param {string | undefined} rawUrl
 * @returns {URL}
 */
function parseRequestUrl(rawUrl) {
  try {
    return new URL(rawUrl || "/", "http://localhost");
  } catch {
    throw new HttpError(400, { error: "URL inválida" });
  }
}

/**
 * Extrae el path "crudo" de `req.url` SIN normalizar segmentos `..` (a
 * diferencia de `new URL(...).pathname`). Se usa para servir estáticos, de modo
 * que un intento de path traversal como `/../package.json` o `/%2e%2e/x` se
 * detecte y rechace con 403 en lugar de resolverse silenciosamente.
 *
 * @param {string | undefined} rawUrl
 * @returns {string}
 */
function extractRawPathname(rawUrl) {
  let value = rawUrl || "/";

  // Formato absoluto (proxy): descartar esquema y host.
  const absoluteMatch = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\/[^/]*/.exec(value);
  if (absoluteMatch) {
    value = value.slice(absoluteMatch[0].length) || "/";
  }

  const queryIndex = value.indexOf("?");
  if (queryIndex !== -1) value = value.slice(0, queryIndex);
  const hashIndex = value.indexOf("#");
  if (hashIndex !== -1) value = value.slice(0, hashIndex);
  if (!value.startsWith("/")) value = `/${value}`;
  return value;
}

/**
 * Indica si el pathname pertenece a los endpoints de Auth.js (`/api/auth/*`).
 *
 * @param {string} pathname
 * @returns {boolean}
 */
function isAuthPathname(pathname) {
  return pathname === "/api/auth" || pathname.startsWith("/api/auth/");
}

/**
 * Divide el pathname en segmentos decodificados, ignorando barras vacías.
 *
 * @param {string} pathname
 * @returns {string[]}
 */
function splitPathSegments(pathname) {
  const rawSegments = pathname.split("/").filter((segment) => segment.length > 0);
  try {
    return rawSegments.map((segment) => decodeURIComponent(segment));
  } catch {
    throw new HttpError(400, { error: "Ruta inválida" });
  }
}

/**
 * Lee el cuerpo de la petición con límite de tamaño (100 KB).
 *
 * @param {IncomingMessage} req
 * @returns {Promise<Buffer>}
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const contentLengthHeader = req.headers["content-length"];
    if (contentLengthHeader !== undefined) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
        reject(
          new HttpError(413, {
            error: "El cuerpo de la petición supera el máximo permitido (100 KB)",
          }),
        );
        return;
      }
    }

    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let settled = false;

    const cleanup = () => {
      req.off("data", onData);
      req.off("end", onEnd);
      req.off("error", onError);
      req.off("aborted", onAborted);
      req.off("close", onClose);
    };

    /** @param {Buffer} value */
    const succeed = (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    /** @param {unknown} reason */
    const fail = (reason) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(reason);
    };

    /** @param {Buffer} chunk */
    const onData = (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        if (typeof req.pause === "function") req.pause();
        fail(
          new HttpError(413, {
            error: "El cuerpo de la petición supera el máximo permitido (100 KB)",
          }),
        );
        return;
      }
      chunks.push(chunk);
    };

    const onEnd = () => succeed(Buffer.concat(chunks));
    const onError = () =>
      fail(
        new HttpError(400, {
          error: "No se pudo leer el cuerpo de la petición",
        }),
      );
    const onAborted = () =>
      fail(
        new HttpError(400, {
          error: "Petición cancelada por el cliente",
        }),
      );
    const onClose = () => {
      if (!settled && !req.complete) {
        fail(
          new HttpError(400, {
            error: "Petición cancelada por el cliente",
          }),
        );
      }
    };

    req.on("data", onData);
    req.on("end", onEnd);
    req.on("error", onError);
    req.on("aborted", onAborted);
    req.on("close", onClose);
  });
}

/**
 * Lee y parsea el cuerpo JSON. Lanza `HttpError(400, { error: "JSON inválido" })`
 * si el cuerpo está vacío o no es JSON válido, y `HttpError(413, ...)` si supera
 * los 100 KB.
 *
 * @param {IncomingMessage} req
 * @returns {Promise<unknown>}
 */
async function readJsonBody(req) {
  const rawBuffer = await readBody(req);
  const text = rawBuffer.toString("utf8").replace(/^\uFEFF/, "");
  if (text.trim().length === 0) {
    throw new HttpError(400, { error: "JSON inválido" });
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, { error: "JSON inválido" });
  }
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// ---------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------

/**
 * Valida el cuerpo de `POST /api/tasks`.
 *
 * @param {unknown} body
 * @returns {{ values: { title: string, notes: string, priority: Priority } | null, details: Record<string, string> }}
 */
function validateCreatePayload(body) {
  /** @type {Record<string, string>} */
  const details = {};
  if (!isPlainObject(body)) {
    return {
      values: null,
      details: { body: "El cuerpo debe ser un objeto JSON" },
    };
  }

  /** @type {string | undefined} */
  let title;
  if (!Object.hasOwn(body, "title") || body.title === undefined || body.title === null) {
    details.title = "El título es obligatorio";
  } else if (typeof body.title !== "string") {
    details.title = "El título debe ser un texto";
  } else {
    const trimmed = body.title.trim();
    if (trimmed.length === 0) {
      details.title = "El título no puede estar vacío";
    } else if (trimmed.length > MAX_TITLE_LENGTH) {
      details.title = `El título no puede superar los ${MAX_TITLE_LENGTH} caracteres`;
    } else {
      title = trimmed;
    }
  }

  let notes = "";
  if (Object.hasOwn(body, "notes") && body.notes !== undefined) {
    if (typeof body.notes !== "string") {
      details.notes = "Las notas deben ser un texto";
    } else {
      const trimmed = body.notes.trim();
      if (trimmed.length > MAX_NOTES_LENGTH) {
        details.notes = `Las notas no pueden superar los ${MAX_NOTES_LENGTH} caracteres`;
      } else {
        notes = trimmed;
      }
    }
  }

  /** @type {Priority} */
  let priority = "media";
  if (Object.hasOwn(body, "priority") && body.priority !== undefined) {
    if (typeof body.priority !== "string" || !PRIORITIES.includes(body.priority)) {
      details.priority = `La prioridad debe ser una de: ${PRIORITIES.join(", ")}`;
    } else {
      priority = /** @type {Priority} */ (body.priority);
    }
  }

  if (Object.keys(details).length > 0 || title === undefined) {
    if (title === undefined && details.title === undefined) {
      details.title = "El título es obligatorio";
    }
    return { values: null, details };
  }

  return { values: { title, notes, priority }, details: {} };
}

/**
 * Valida el cuerpo parcial de `PATCH /api/tasks/:id`. Ignora campos
 * desconocidos; rechaza el body si no contiene ningún campo válido conocido.
 *
 * @param {unknown} body
 * @returns {{ values: { title?: string, notes?: string, priority?: Priority, completed?: boolean } | null, details: Record<string, string> }}
 */
function validatePatchPayload(body) {
  if (!isPlainObject(body)) {
    return {
      values: null,
      details: { body: "El cuerpo debe ser un objeto JSON" },
    };
  }

  /** @type {Record<string, string>} */
  const details = {};
  /** @type {{ title?: string, notes?: string, priority?: Priority, completed?: boolean }} */
  const values = {};
  let hasKnownField = false;

  if (Object.hasOwn(body, "title")) {
    hasKnownField = true;
    if (typeof body.title !== "string") {
      details.title = "El título debe ser un texto";
    } else {
      const trimmed = body.title.trim();
      if (trimmed.length === 0) {
        details.title = "El título no puede estar vacío";
      } else if (trimmed.length > MAX_TITLE_LENGTH) {
        details.title = `El título no puede superar los ${MAX_TITLE_LENGTH} caracteres`;
      } else {
        values.title = trimmed;
      }
    }
  }

  if (Object.hasOwn(body, "notes")) {
    hasKnownField = true;
    if (typeof body.notes !== "string") {
      details.notes = "Las notas deben ser un texto";
    } else {
      const trimmed = body.notes.trim();
      if (trimmed.length > MAX_NOTES_LENGTH) {
        details.notes = `Las notas no pueden superar los ${MAX_NOTES_LENGTH} caracteres`;
      } else {
        values.notes = trimmed;
      }
    }
  }

  if (Object.hasOwn(body, "priority")) {
    hasKnownField = true;
    if (typeof body.priority !== "string" || !PRIORITIES.includes(body.priority)) {
      details.priority = `La prioridad debe ser una de: ${PRIORITIES.join(", ")}`;
    } else {
      values.priority = /** @type {Priority} */ (body.priority);
    }
  }

  if (Object.hasOwn(body, "completed")) {
    hasKnownField = true;
    if (typeof body.completed !== "boolean") {
      details.completed = "El campo completed debe ser un valor booleano";
    } else {
      values.completed = body.completed;
    }
  }

  if (!hasKnownField) {
    return {
      values: null,
      details: {
        body:
          "Debes enviar al menos un campo válido: title, notes, priority o completed",
      },
    };
  }

  if (Object.keys(details).length > 0) {
    return { values: null, details };
  }

  return { values, details: {} };
}

// ---------------------------------------------------------------------------
// API handler
// ---------------------------------------------------------------------------

/**
 * @param {ServerResponse} res
 * @param {unknown} error
 */
function handleApiError(res, error) {
  if (res.headersSent) {
    if (!res.writableEnded) {
      try {
        res.end();
      } catch {
        // La conexión ya puede estar cerrada.
      }
    }
    return;
  }

  if (error instanceof HttpError) {
    const headers = { ...error.headers };
    if (error.status === 413) headers.Connection = "close";
    sendJson(res, error.status, error.payload, headers);
    return;
  }

  if (error instanceof StorageError) {
    console.error("[tasks-api] Error de almacenamiento:", error);
  } else {
    console.error("[tasks-api] Error inesperado:", error);
  }
  sendJson(res, 500, { error: "Error interno del servidor" });
}

/**
 * Maneja `GET`/`POST`/`OPTIONS` sobre `/api/tasks`.
 *
 * @param {IncomingMessage} req
 * @param {ServerResponse} res
 * @param {string} method
 * @param {ReturnType<typeof createTaskStore>} store
 */
/**
 * Comprueba que una petición con cuerpo declare un Content-Type JSON.
 * Evita CSRF de escritura mediante "simple requests" (`text/plain`, formularios).
 *
 * @param {IncomingMessage} req
 * @returns {boolean}
 */
function isJsonRequest(req) {
  const header = req.headers["content-type"];
  const value = Array.isArray(header) ? header[0] : header;
  if (typeof value !== "string") return false;
  const mime = value.split(";")[0].trim().toLowerCase();
  return mime === "application/json" || mime.endsWith("+json");
}

/**
 * Rechaza peticiones de API con `Origin` o `Sec-Fetch-Site` de otro origen.
 * Las peticiones sin esas cabeceras (clientes no navegador, mismos orígenes
 * antiguos) se permiten.
 *
 * @param {IncomingMessage} req
 * @returns {string | null} Mensaje de error o `null` si el origen es válido.
 */
function checkRequestOrigin(req) {
  const origin = req.headers.origin;
  if (typeof origin === "string" && origin.length > 0) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const requestHost = String(req.headers.host || "").toLowerCase();
      if (!requestHost || originHost !== requestHost) return "Origen no permitido";
    } catch {
      return "Origen no permitido";
    }
  }
  const fetchSite = req.headers["sec-fetch-site"];
  if (typeof fetchSite === "string" && fetchSite !== "same-origin" && fetchSite !== "none") {
    return "Origen no permitido";
  }
  return null;
}

async function handleCollectionRequest(req, res, method, store) {
  if (method === "OPTIONS") {
    sendNoContent(res, { Allow: ALLOW_COLLECTION });
    return;
  }

  if (method === "GET") {
    const tasks = await store.listTasks();
    sendJson(res, 200, { tasks });
    return;
  }

  if (method === "POST") {
    if (!isJsonRequest(req)) {
      sendJson(res, 415, { error: "Content-Type no soportado: usa application/json" });
      return;
    }
    const body = await readJsonBody(req);
    const { values, details } = validateCreatePayload(body);
    if (!values) {
      sendJson(res, 400, { error: "Datos inválidos", details });
      return;
    }
    const task = await store.createTask(values);
    sendJson(res, 201, { task });
    return;
  }

  sendJson(
    res,
    405,
    { error: "Método no permitido" },
    { Allow: ALLOW_COLLECTION },
  );
}

/**
 * Maneja `GET`/`PATCH`/`DELETE`/`OPTIONS` sobre `/api/tasks/:id`.
 *
 * @param {IncomingMessage} req
 * @param {ServerResponse} res
 * @param {string} method
 * @param {string} id
 * @param {ReturnType<typeof createTaskStore>} store
 */
async function handleItemRequest(req, res, method, id, store) {
  if (method === "OPTIONS") {
    sendNoContent(res, { Allow: ALLOW_ITEM });
    return;
  }

  if (method === "GET") {
    const task = await store.getTask(id);
    if (!task) {
      sendJson(res, 404, { error: "Tarea no encontrada" });
      return;
    }
    sendJson(res, 200, { task });
    return;
  }

  if (method === "PATCH") {
    if (!isJsonRequest(req)) {
      sendJson(res, 415, { error: "Content-Type no soportado: usa application/json" });
      return;
    }
    const body = await readJsonBody(req);
    const { values, details } = validatePatchPayload(body);
    if (!values) {
      sendJson(res, 400, { error: "Datos inválidos", details });
      return;
    }
    const task = await store.updateTask(id, values);
    if (!task) {
      sendJson(res, 404, { error: "Tarea no encontrada" });
      return;
    }
    sendJson(res, 200, { task });
    return;
  }

  if (method === "DELETE") {
    const task = await store.deleteTask(id);
    if (!task) {
      sendJson(res, 404, { error: "Tarea no encontrada" });
      return;
    }
    sendJson(res, 200, { task });
    return;
  }

  sendJson(
    res,
    405,
    { error: "Método no permitido" },
    { Allow: ALLOW_ITEM },
  );
}

/**
 * Crea el handler de la API: Auth.js en `/api/auth/*` y tareas en `/api/tasks*`.
 *
 * Espera que `req.url` contenga el path completo empezando por `/api` (p. ej.
 * `/api/tasks`, `/api/tasks/abc`, `/api/tasks?x=1`, `/api/auth/session`).
 * Las rutas de Auth.js se delegan primero al handler de autenticación. Todas
 * las rutas `/api/tasks*` (salvo `OPTIONS`) exigen una sesión válida; si no la
 * hay responden `401 { error: "No autorizado" }`. Respuestas JSON con
 * `Cache-Control: no-store`.
 *
 * `publicDir` se acepta por contrato/firma compartida, pero el handler de API
 * no sirve archivos estáticos.
 *
 * @param {{ dataFile?: string, publicDir?: string }} [options]
 * @returns {(req: IncomingMessage, res: ServerResponse) => Promise<void>}
 */
export function createApiHandler({ dataFile, publicDir } = {}) {
  void publicDir;
  const store = createTaskStore({ dataFile });
  const authHandler = createAuthHandler();

  return async function apiHandler(req, res) {
    try {
      const method = (req.method || "GET").toUpperCase();
      const url = parseRequestUrl(req.url);

      // Auth.js siempre va primero: /api/auth/*
      if (isAuthPathname(url.pathname)) {
        await authHandler(req, res);
        return;
      }

      const originError = checkRequestOrigin(req);
      if (originError) {
        sendJson(res, 403, { error: originError });
        return;
      }

      const segments = splitPathSegments(url.pathname);

      if (segments[0] !== "api") {
        sendJson(res, 404, { error: "Ruta no encontrada" });
        return;
      }

      const resource = segments[1];
      const id = segments[2];
      const isKnownResource = resource === "tasks" && segments.length <= 3 && segments.length >= 2;

      if (!isKnownResource) {
        if (method === "OPTIONS") {
          sendNoContent(res, { Allow: ALLOW_ANY });
          return;
        }
        sendJson(res, 404, { error: "Ruta no encontrada" });
        return;
      }

      // Preflight permitido sin sesión; el resto de /api/tasks exige sesión.
      if (method !== "OPTIONS") {
        const session = await getAuthSession(req);
        if (!session || !session.user) {
          sendJson(res, 401, { error: "No autorizado" });
          return;
        }
      }

      if (segments.length === 2) {
        await handleCollectionRequest(req, res, method, store);
      } else {
        await handleItemRequest(req, res, method, id, store);
      }
    } catch (error) {
      handleApiError(res, error);
    }
  };
}

// ---------------------------------------------------------------------------
// Servidor estático + API
// ---------------------------------------------------------------------------

/**
 * Devuelve el Content-Type según la extensión del archivo.
 *
 * @param {string} filePath
 * @returns {string}
 */
function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

/**
 * Lee un archivo regular; devuelve `null` si no existe o es un directorio.
 *
 * @param {string} filePath
 * @returns {Promise<Buffer | null>}
 */
async function readStaticFile(filePath) {
  try {
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) return null;
    return await fs.readFile(filePath);
  } catch (error) {
    const code = /** @type {NodeJS.ErrnoException} */ (error)?.code;
    if (code === "ENOENT" || code === "ENOTDIR") return null;
    throw error;
  }
}

/**
 * Crea el servidor HTTP completo: API en `/api/*`, estáticos de `publicDir` y
 * fallback SPA a `index.html`.
 *
 * @param {{ dataFile?: string, publicDir?: string }} [options]
 * @returns {http.Server}
 */
export function createAppServer({ dataFile, publicDir } = {}) {
  const apiHandler = createApiHandler({ dataFile, publicDir });
  const authHandler = createAuthHandler();
  const staticRoot = path.resolve(
    publicDir || path.join(process.cwd(), "dist"),
  );
  const indexFile = path.join(staticRoot, "index.html");

  /**
   * Envía `index.html` con 200 o, si no existe, un 404 claro indicando que hay
   * que compilar el frontend.
   *
   * @param {ServerResponse} res
   * @param {boolean} headOnly
   */
  async function sendIndexOrBuildHint(res, headOnly) {
    const indexData = await readStaticFile(indexFile);
    if (indexData) {
      sendBuffer(res, 200, indexData, "text/html; charset=utf-8", headOnly, {
        "Cache-Control": "no-cache",
      });
      return;
    }
    const hint = [
      "<!doctype html>",
      '<html lang="es">',
      "<head>",
      '<meta charset="utf-8">',
      "<title>404 - Frontend no compilado</title>",
      "</head>",
      "<body>",
      "<h1>404 - Frontend no compilado</h1>",
      "<p>No se encontró <code>dist/index.html</code>.</p>",
      "<p>Ejecuta <code>npm run build</code> para generar el frontend y vuelve a intentarlo.</p>",
      "</body>",
      "</html>",
      "",
    ].join("\n");
    sendBuffer(
      res,
      404,
      Buffer.from(hint, "utf8"),
      "text/html; charset=utf-8",
      headOnly,
      { "Cache-Control": "no-store" },
    );
  }

  /**
   * Sirve un archivo estático de `staticRoot` o aplica el fallback SPA.
   *
   * @param {ServerResponse} res
   * @param {string} rawPathname Path sin normalizar (ver `extractRawPathname`).
   * @param {boolean} headOnly
   */
  async function serveStatic(res, rawPathname, headOnly) {
    /** @type {string} */
    let decoded;
    try {
      decoded = decodeURIComponent(rawPathname);
    } catch {
      sendText(res, 400, "Solicitud inválida");
      return;
    }

    if (decoded.includes("\0")) {
      sendText(res, 400, "Solicitud inválida");
      return;
    }

    const relativePath = decoded.replace(/^\/+/, "");
    if (relativePath.length === 0) {
      await sendIndexOrBuildHint(res, headOnly);
      return;
    }

    const candidate = path.resolve(staticRoot, relativePath);
    const isInsideRoot =
      candidate === staticRoot || candidate.startsWith(staticRoot + path.sep);
    if (!isInsideRoot) {
      sendText(res, 403, "403 Forbidden");
      return;
    }

    const fileData = await readStaticFile(candidate);
    if (fileData) {
      const contentType = contentTypeFor(candidate);
      const headers = contentType.startsWith("text/html")
        ? { "Cache-Control": "no-cache" }
        : relativePath.startsWith("assets/")
          ? { "Cache-Control": "public, max-age=31536000, immutable" }
          : {};
      sendBuffer(res, 200, fileData, contentType, headOnly, headers);
      return;
    }

    // Fallback SPA: rutas GET/HEAD que no corresponden a un archivo.
    await sendIndexOrBuildHint(res, headOnly);
  }

  const server = http.createServer((req, res) => {
    void (async () => {
      let isApiRequest = false;
      let isAuthRequest = false;
      try {
        const method = (req.method || "GET").toUpperCase();
        const url = parseRequestUrl(req.url);
        const pathname = url.pathname;

        // Auth.js se enruta ANTES que el handler de tareas.
        isAuthRequest = isAuthPathname(pathname);
        if (isAuthRequest) {
          await authHandler(req, res);
          return;
        }

        isApiRequest =
          pathname === "/api" || pathname.startsWith("/api/");

        if (isApiRequest) {
          await apiHandler(req, res);
          return;
        }

        if (method !== "GET" && method !== "HEAD") {
          sendJson(
            res,
            405,
            { error: "Método no permitido" },
            { Allow: "GET, HEAD" },
          );
          return;
        }

        await serveStatic(res, extractRawPathname(req.url), method === "HEAD");
      } catch (error) {
        const parseFailure = error instanceof HttpError;
        if (res.headersSent) {
          if (!res.writableEnded) {
            try {
              res.end();
            } catch {
              // Conexión ya cerrada.
            }
          }
          return;
        }
        if (parseFailure) {
          sendText(res, error.status, error.message);
          return;
        }
        console.error("[server] Error inesperado:", error);
        if (isApiRequest || isAuthRequest) {
          sendJson(res, 500, { error: "Error interno del servidor" });
        } else {
          sendText(res, 500, "Error interno del servidor");
        }
      }
    })();
  });

  return server;
}
