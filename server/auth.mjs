/**
 * Autenticación con Auth.js (`@auth/core`) y adaptador Node nativo.
 *
 * - Un único usuario propietario (`jeimson`). La contraseña NO se guarda en
 *   claro: solo se compara su derivación scrypt con sal fija y un hash en hex
 *   usando `crypto.scryptSync` + `crypto.timingSafeEqual`.
 * - El secreto de Auth.js se toma de `AUTH_SECRET` o de `data/.auth-secret`
 *   (se genera y guarda si no existe). Nunca se registra en consola.
 * - `createAuthHandler()` expone los endpoints de Auth.js bajo `/api/auth/*`
 *   adaptando `IncomingMessage`/`ServerResponse` a Web `Request`/`Response`.
 * - `getAuthSession(req)` valida la cookie de sesión contra Auth.js y devuelve
 *   la sesión (o `null`). La usan las rutas protegidas de tareas.
 *
 * @module server/auth
 */
import { Auth } from "@auth/core";
import Credentials from "@auth/core/providers/credentials";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** @typedef {import("node:http").IncomingMessage} IncomingMessage */
/** @typedef {import("node:http").ServerResponse} ServerResponse */

const USERNAME = "jeimson";
const OWNER_NAME = "Jeimson";
const OWNER_ROLE = "owner";

// Derivación scrypt de la contraseña del propietario (sal + hash en hex).
// No se almacena la contraseña en claro en el repositorio.
const PASSWORD_SALT = "1cf62cbd5d00d7f6042c1ca86a140a7f";
const PASSWORD_HASH_HEX =
  "b7b3ea72a5491cc789c219bb58d423fc33889dde42ceb504510cbec6d5fa2cd743ab54a5b8145d52296daf341ebaf378f12912f042cd10c965953320119f771c";
const PASSWORD_HASH = Buffer.from(PASSWORD_HASH_HEX, "hex");
const PASSWORD_KEY_LENGTH = 64;

const BASE_PATH = "/api/auth";
const MAX_AUTH_BODY_BYTES = 64 * 1024;
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 28800 (8 horas)
const SESSION_UPDATE_AGE_SECONDS = 60 * 60; // 3600 (1 hora)

/** Cabeceras hop-by-hop que no deben reenviarse al Request Web. */
const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "expect",
]);

/**
 * Compara dos cadenas en tiempo constante (si difieren en longitud devuelve
 * `false` sin llamar a `timingSafeEqual`).
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function safeStringEqual(a, b) {
  const bufferA = Buffer.from(a, "utf8");
  const bufferB = Buffer.from(b, "utf8");
  if (bufferA.length !== bufferB.length) {
    // Aun así recorremos el contenido derivado para no acortar el trabajo.
    timingSafeEqual(bufferA, bufferA);
    return false;
  }
  return timingSafeEqual(bufferA, bufferB);
}

/**
 * Comprueba usuario y contraseña. Siempre calcula scrypt (aunque el usuario no
 * coincida) para no revelar por tiempos si el usuario existe.
 *
 * @param {unknown} username
 * @param {unknown} password
 * @returns {boolean}
 */
function verifyOwnerCredentials(username, password) {
  const usernameValue = typeof username === "string" ? username : "";
  const passwordValue = typeof password === "string" ? password : "";

  const derived = scryptSync(passwordValue, PASSWORD_SALT, PASSWORD_KEY_LENGTH);
  const passwordMatches =
    derived.length === PASSWORD_HASH.length && timingSafeEqual(derived, PASSWORD_HASH);
  const usernameMatches = safeStringEqual(usernameValue, USERNAME);

  return passwordMatches && usernameMatches;
}

/**
 * Ruta del archivo del secreto de Auth.js. Se puede sobrescribir con
 * `AUTH_SECRET_FILE`; por defecto `data/.auth-secret` junto al proyecto.
 *
 * @returns {string}
 */
function resolveSecretFile() {
  const fromEnv = process.env.AUTH_SECRET_FILE;
  if (typeof fromEnv === "string" && fromEnv.trim().length > 0) {
    return path.resolve(fromEnv);
  }
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(moduleDir, "..", "data", ".auth-secret");
}

/**
 * Lee un secreto no vacío de un archivo; devuelve `null` si no existe o está
 * vacío. No incluye el contenido en los mensajes de error.
 *
 * @param {string} file
 * @returns {string | null}
 */
function readSecretFile(file) {
  try {
    const value = fs.readFileSync(file, "utf8").trim();
    return value.length > 0 ? value : null;
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error)?.code === "ENOENT") {
      return null;
    }
    throw new Error("No se pudo leer el secreto de autenticación");
  }
}

/**
 * Obtiene `AUTH_SECRET` del entorno o de `data/.auth-secret`. Si no existe (o
 * está vacío), genera un valor aleatorio y lo guarda sin mostrarlo en consola.
 *
 * @returns {string}
 */
function loadOrCreateAuthSecret() {
  const envSecret = process.env.AUTH_SECRET;
  if (typeof envSecret === "string" && envSecret.trim().length > 0) {
    return envSecret.trim();
  }

  const secretFile = resolveSecretFile();
  const existing = readSecretFile(secretFile);
  if (existing) return existing;

  const generated = randomBytes(32).toString("hex");
  try {
    fs.mkdirSync(path.dirname(secretFile), { recursive: true });
    fs.writeFileSync(secretFile, `${generated}\n`, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    return generated;
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error)?.code === "EEXIST") {
      // Otra instancia pudo crearlo entre medias; si está vacío lo rellenamos.
      const raced = readSecretFile(secretFile);
      if (raced) return raced;
      try {
        fs.writeFileSync(secretFile, `${generated}\n`, {
          encoding: "utf8",
          mode: 0o600,
        });
        return generated;
      } catch {
        throw new Error("No se pudo guardar el secreto de autenticación");
      }
    }
    throw new Error("No se pudo guardar el secreto de autenticación");
  }
}

/**
 * Configuración de Auth.js (se construye de forma perezosa y se reutiliza).
 *
 * @returns {import("@auth/core").AuthConfig}
 */
function createAuthConfig() {
  const secret = loadOrCreateAuthSecret();

  return {
    basePath: BASE_PATH,
    trustHost: true,
    secret,
    session: {
      strategy: "jwt",
      maxAge: SESSION_MAX_AGE_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
    },
    providers: [
      Credentials({
        credentials: {
          username: { label: "Usuario" },
          password: { label: "Contraseña", type: "password" },
        },
        async authorize(credentials) {
          const ok = verifyOwnerCredentials(
            credentials?.username,
            credentials?.password,
          );
          if (!ok) return null;
          return { id: "jeimson", name: OWNER_NAME };
        },
      }),
    ],
    callbacks: {
      async jwt({ token, user }) {
        if (user) {
          token.id = typeof user.id === "string" && user.id.length > 0 ? user.id : "jeimson";
          token.name = OWNER_NAME;
          token.role = OWNER_ROLE;
        }
        if (typeof token.name !== "string" || token.name.length === 0) {
          token.name = OWNER_NAME;
        }
        if (typeof token.role !== "string" || token.role.length === 0) {
          token.role = OWNER_ROLE;
        }
        return token;
      },
      async session({ session, token }) {
        const name =
          typeof token.name === "string" && token.name.length > 0
            ? token.name
            : OWNER_NAME;
        const role =
          typeof token.role === "string" && token.role.length > 0
            ? token.role
            : OWNER_ROLE;

        session.user = {
          ...(session.user ?? {}),
          name,
          role,
        };
        // Se expone también a nivel de sesión por comodidad del cliente.
        session.role = role;
        return session;
      },
    },
  };
}

/** @type {import("@auth/core").AuthConfig | null} */
let cachedAuthConfig = null;

/**
 * Devuelve la configuración de Auth.js (cacheada en el proceso).
 *
 * @returns {import("@auth/core").AuthConfig}
 */
export function getAuthConfig() {
  if (!cachedAuthConfig) cachedAuthConfig = createAuthConfig();
  return cachedAuthConfig;
}

/**
 * Construye la URL de la petición a partir de `req.url` y `req.headers.host`.
 *
 * @param {IncomingMessage} req
 * @returns {URL}
 */
function buildRequestUrl(req) {
  const hostHeader = req.headers?.host;
  const host =
    typeof hostHeader === "string" && hostHeader.length > 0 ? hostHeader : "localhost";
  return new URL(req.url || "/", `http://${host}`);
}

/**
 * Error de petición controlado del adaptador de auth.
 */
class AuthRequestError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   */
  constructor(status, message) {
    super(message);
    this.name = "AuthRequestError";
    this.status = status;
  }
}

/**
 * Lee el cuerpo de la petición (con límite de tamaño).
 *
 * @param {IncomingMessage} req
 * @returns {Promise<Buffer>}
 */
function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const contentLengthHeader = req.headers["content-length"];
    if (contentLengthHeader !== undefined) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > MAX_AUTH_BODY_BYTES) {
        reject(new AuthRequestError(413, "Petición demasiado grande"));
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
      if (size > MAX_AUTH_BODY_BYTES) {
        if (typeof req.pause === "function") req.pause();
        fail(new AuthRequestError(413, "Petición demasiado grande"));
        return;
      }
      chunks.push(chunk);
    };

    const onEnd = () => succeed(Buffer.concat(chunks));
    const onError = () => fail(new AuthRequestError(400, "Petición inválida"));
    const onAborted = () => fail(new AuthRequestError(400, "Petición cancelada"));
    const onClose = () => {
      if (!settled && !req.complete) {
        fail(new AuthRequestError(400, "Petición cancelada"));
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
 * Copia las cabeceras de Node a un objeto `Headers` de la Web API.
 *
 * @param {import("node:http").IncomingHttpHeaders} nodeHeaders
 * @returns {Headers}
 */
function toWebHeaders(nodeHeaders) {
  const headers = new Headers();
  for (const [rawName, rawValue] of Object.entries(nodeHeaders)) {
    if (rawValue === undefined) continue;
    const name = rawName.toLowerCase();
    if (
      HOP_BY_HOP_HEADERS.has(name) ||
      name === "host" ||
      name === "content-length"
    ) {
      continue;
    }
    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    if (name === "cookie") {
      if (values.length > 0) headers.set("cookie", values.join("; "));
      continue;
    }
    for (const value of values) {
      try {
        headers.append(name, String(value));
      } catch {
        // Cabecera no válida para la API Web: se omite.
      }
    }
  }
  return headers;
}

/**
 * Envía una respuesta JSON de error del adaptador de auth.
 *
 * @param {ServerResponse} res
 * @param {number} status
 * @param {Record<string, unknown>} payload
 * @param {Record<string, string>} [extraHeaders]
 */
function sendAuthJson(res, status, payload, extraHeaders = {}) {
  if (res.headersSent) {
    if (!res.writableEnded) res.end();
    return;
  }
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Length", Buffer.byteLength(body, "utf8"));
  for (const [name, value] of Object.entries(extraHeaders)) {
    res.setHeader(name, value);
  }
  res.end(body);
}

/**
 * Copia una respuesta Web (`Response`) de Auth.js a `ServerResponse`,
 * incluyendo todas las cookies `Set-Cookie` y forzando `Cache-Control: no-store`.
 *
 * @param {Response} webResponse
 * @param {ServerResponse} res
 */
async function sendWebResponse(webResponse, res) {
  if (res.writableEnded) return;

  res.statusCode = webResponse.status;

  for (const [name, value] of webResponse.headers) {
    if (name.toLowerCase() === "set-cookie") continue;
    try {
      res.setHeader(name, value);
    } catch {
      // Ignorar cabeceras que Node no acepte.
    }
  }

  const setCookies =
    typeof webResponse.headers.getSetCookie === "function"
      ? webResponse.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    res.setHeader("Set-Cookie", setCookies);
  } else {
    const singleCookie = webResponse.headers.get("set-cookie");
    if (singleCookie) res.setHeader("Set-Cookie", singleCookie);
  }

  res.setHeader("Cache-Control", "no-store");

  const body = Buffer.from(await webResponse.arrayBuffer());
  if (body.length > 0) {
    res.end(body);
  } else {
    res.end();
  }
}

/**
 * Crea el handler Node para los endpoints de Auth.js (`/api/auth/*`).
 *
 * Convierte `IncomingMessage` en un Web `Request` con la URL completa
 * (`http://<host><req.url>`), cabeceras (cookie, content-type, etc.) y cuerpo
 * cuando corresponde; después ejecuta `Auth(request, config)` y vuelca la
 * respuesta (status, cabeceras, todas las `Set-Cookie` y cuerpo) en
 * `ServerResponse`.
 *
 * @returns {(req: IncomingMessage, res: ServerResponse) => Promise<void>}
 */
export function createAuthHandler() {
  return async function authHandler(req, res) {
    try {
      const method = (req.method || "GET").toUpperCase();
      const url = buildRequestUrl(req);
      const headers = toWebHeaders(req.headers);

      /** @type {Uint8Array | undefined} */
      let body;
      if (method !== "GET" && method !== "HEAD") {
        const rawBody = await readRequestBody(req);
        if (rawBody.length > 0) {
          body = new Uint8Array(
            rawBody.buffer,
            rawBody.byteOffset,
            rawBody.byteLength,
          );
        }
      }

      /** @type {RequestInit} */
      const init = { method, headers };
      if (body !== undefined) init.body = body;

      const request = new Request(url, init);
      const config = getAuthConfig();
      const response = await Auth(request, config);
      await sendWebResponse(response, res);
    } catch (error) {
      if (error instanceof AuthRequestError) {
        if (!res.headersSent) {
          const extra = error.status === 413 ? { Connection: "close" } : {};
          sendAuthJson(res, error.status, { error: error.message }, extra);
        }
        return;
      }

      if (!res.headersSent) {
        console.error(
          "[auth] Error interno al procesar la petición:",
          error instanceof Error ? `${error.name}: ${error.message}` : "Error desconocido",
        );
        sendAuthJson(res, 500, { error: "Error interno del servidor" });
      } else if (!res.writableEnded) {
        try {
          res.end();
        } catch {
          // La conexión ya puede estar cerrada.
        }
      }
    }
  };
}

/**
 * Obtiene la sesión actual validando la cookie de la petición contra Auth.js.
 *
 * Llama internamente a `GET /api/auth/session` con la cabecera `cookie`
 * original y devuelve el objeto de sesión si contiene `user`; en cualquier
 * otro caso (sin cookie, cookie inválida/caducada, error) devuelve `null`.
 *
 * @param {IncomingMessage} req
 * @returns {Promise<Record<string, any> | null>}
 */
export async function getAuthSession(req) {
  const rawCookie = req.headers?.cookie;
  const cookie = Array.isArray(rawCookie) ? rawCookie.join("; ") : rawCookie;
  if (typeof cookie !== "string" || cookie.trim().length === 0) {
    return null;
  }

  try {
    const originUrl = buildRequestUrl(req);
    const headers = new Headers({
      accept: "application/json",
      cookie,
    });
    const request = new Request(
      new URL("/api/auth/session", originUrl.origin),
      { method: "GET", headers },
    );

    const response = await Auth(request, getAuthConfig());
    if (response.status !== 200) return null;

    const session = await response.json();
    if (
      !session ||
      typeof session !== "object" ||
      !session.user ||
      typeof session.user !== "object"
    ) {
      return null;
    }
    return session;
  } catch (error) {
    console.error(
      "[auth] No se pudo verificar la sesión:",
      error instanceof Error ? `${error.name}: ${error.message}` : "Error desconocido",
    );
    return null;
  }
}
