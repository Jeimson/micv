// @vitest-environment node
/**
 * Pruebas de integración reales de Auth.js, la API de tareas y el servidor
 * estático.
 *
 * Cada test levanta `createAppServer` con un `dataFile` y un `publicDir`
 * temporales únicos, escucha en `127.0.0.1:0` y usa `fetch`/`node:http` reales.
 * Al terminar cada test se cierran los servidores y se eliminan los temporales.
 *
 * La API de tareas exige sesión de Auth.js: los tests obtienen una cookie real
 * mediante `GET /api/auth/csrf` + `POST /api/auth/callback/credentials`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import http from "node:http";
import type { IncomingHttpHeaders, OutgoingHttpHeaders, Server } from "node:http";
import { createAppServer } from "../server/app.mjs";

// Secreto exclusivo de pruebas (nunca el de producción) para que Auth.js no
// cree `data/.auth-secret` durante la suite. Si el entorno trae uno, se respeta.
process.env.AUTH_SECRET ||= "micv-test-only-auth-secret-0123456789abcdef";

/**
 * Credencial local para las pruebas que requieren login real.
 * Prioriza `TEST_PASSWORD`; si no existe, lee `data/.test-password` (ignorado
 * por Git). El valor nunca se imprime ni se escribe en archivos versionados.
 */
function loadTestPassword(): string | null {
  const fromEnv = process.env.TEST_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  try {
    const fromFile = readFileSync(
      path.join(process.cwd(), "data", ".test-password"),
      "utf8",
    ).trim();
    return fromFile.length > 0 ? fromFile : null;
  } catch {
    return null;
  }
}

const TEST_PASSWORD = loadTestPassword();
const SKIP_LOGIN = !TEST_PASSWORD;

interface Task {
  id: string;
  title: string;
  notes: string;
  priority: "alta" | "media" | "baja";
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TaskPayload {
  task: Task;
}

interface ListPayload {
  tasks: Task[];
}

interface ErrorPayload {
  error: string;
  details?: Record<string, string>;
}

interface SessionPayload {
  user?: { name?: string; role?: string };
  role?: string;
  expires?: string;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

const servers: Server[] = [];
const tempDirs: string[] = [];

/** Tarro de cookies casero: guarda `Set-Cookie` y las reenvía en `Cookie`. */
class CookieJar {
  private readonly cookies = new Map<string, string>();

  store(response: Response): void {
    const values =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : [];
    for (const raw of values) {
      const [pair] = raw.split(";");
      const index = pair.indexOf("=");
      if (index <= 0) continue;
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      if (value.length === 0 || /;\s*max-age=0\b/i.test(raw)) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  header(): string {
    return [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  get(name: string): string | undefined {
    return this.cookies.get(name);
  }

  has(namePart: string): boolean {
    for (const name of this.cookies.keys()) {
      if (name.includes(namePart)) return true;
    }
    return false;
  }

  names(): string[] {
    return [...this.cookies.keys()];
  }
}

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "micv-api-"));
  tempDirs.push(dir);
  return dir;
}

async function startServer(options: { dataFile?: string; publicDir?: string }): Promise<{
  server: Server;
  baseUrl: string;
}> {
  const server = createAppServer(options);
  servers.push(server);

  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", onError);
      resolve();
    });
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("No se pudo obtener la dirección del servidor");
  }
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function closeServer(server: Server): Promise<void> {
  if (!server.listening) return;
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
}

async function setup(options: { publicDir?: string; dataFile?: string } = {}): Promise<{
  dir: string;
  dataFile: string;
  publicDir: string;
  server: Server;
  baseUrl: string;
}> {
  const dir = await makeTempDir();
  const dataFile = options.dataFile ?? path.join(dir, "data", "tasks.json");
  const publicDir = options.publicDir ?? path.join(dir, "public");
  if (!options.publicDir) await mkdir(publicDir, { recursive: true });
  const { server, baseUrl } = await startServer({ dataFile, publicDir });
  return { dir, dataFile, publicDir, server, baseUrl };
}

async function send(
  url: string,
  method: string,
  payload?: unknown,
  options: { jar?: CookieJar; headers?: Record<string, string> } = {},
): Promise<{ res: Response; body: unknown; text: string }> {
  const hasBody = payload !== undefined;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (hasBody) headers["Content-Type"] = "application/json";
  if (options.jar && options.jar.header().length > 0) headers.Cookie = options.jar.header();
  Object.assign(headers, options.headers ?? {});

  const res = await fetch(url, {
    method,
    headers,
    body: hasBody
      ? typeof payload === "string"
        ? payload
        : JSON.stringify(payload)
      : undefined,
  });
  options.jar?.store(res);
  const text = await res.text();
  let body: unknown = null;
  if (text.length > 0) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = text;
    }
  }
  return { res, body, text };
}

// ---------------------------------------------------------------------------
// Auth.js: helpers de login/logout reales
// ---------------------------------------------------------------------------

async function authFetch(
  baseUrl: string,
  pathname: string,
  jar: CookieJar,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const cookie = jar.header();
  if (cookie.length > 0) headers.set("Cookie", cookie);
  const res = await fetch(`${baseUrl}${pathname}`, {
    ...init,
    headers,
    redirect: "manual",
  });
  jar.store(res);
  return res;
}

async function fetchCsrfToken(baseUrl: string, jar: CookieJar): Promise<string> {
  const res = await authFetch(baseUrl, "/api/auth/csrf", jar, { method: "GET" });
  expect(res.status).toBe(200);
  const payload = (await res.json()) as { csrfToken?: unknown };
  expect(typeof payload.csrfToken).toBe("string");
  return payload.csrfToken as string;
}

async function postAuthForm(
  baseUrl: string,
  pathname: string,
  jar: CookieJar,
  fields: Record<string, string>,
): Promise<Response> {
  return authFetch(baseUrl, pathname, jar, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields).toString(),
  });
}

async function login(
  baseUrl: string,
  jar: CookieJar,
  overrides: Partial<Record<"csrfToken" | "username" | "password" | "callbackUrl", string>> = {},
): Promise<Response> {
  const csrfToken = await fetchCsrfToken(baseUrl, jar);
  return postAuthForm(baseUrl, "/api/auth/callback/credentials", jar, {
    csrfToken,
    username: "jeimson",
    password: TEST_PASSWORD ?? "",
    callbackUrl: `${baseUrl}/#/panel`,
    ...overrides,
  });
}

async function getSession(
  baseUrl: string,
  jar: CookieJar,
): Promise<{ res: Response; body: SessionPayload | null }> {
  const res = await authFetch(baseUrl, "/api/auth/session", jar, { method: "GET" });
  const body = (await res.json()) as SessionPayload | null;
  return { res, body };
}

async function logout(baseUrl: string, jar: CookieJar): Promise<Response> {
  const csrfToken = await fetchCsrfToken(baseUrl, jar);
  return postAuthForm(baseUrl, "/api/auth/signout", jar, {
    csrfToken,
    callbackUrl: `${baseUrl}/`,
  });
}

/** Servidor efímero + sesión iniciada con credenciales reales. */
async function setupAuthed(options: { publicDir?: string; dataFile?: string } = {}): Promise<{
  dir: string;
  dataFile: string;
  publicDir: string;
  server: Server;
  baseUrl: string;
  jar: CookieJar;
}> {
  const ctx = await setup(options);
  const jar = new CookieJar();
  const res = await login(ctx.baseUrl, jar);
  expect(res.status).toBe(302);
  expect(jar.has("session-token")).toBe(true);
  return { ...ctx, jar };
}

async function createTask(
  baseUrl: string,
  payload: unknown,
  jar: CookieJar,
): Promise<{ res: Response; body: TaskPayload }> {
  const { res, body } = await send(`${baseUrl}/api/tasks`, "POST", payload, { jar });
  return { res, body: body as TaskPayload };
}

async function listTasks(baseUrl: string, jar: CookieJar): Promise<Task[]> {
  const { res, body } = await send(`${baseUrl}/api/tasks`, "GET", undefined, { jar });
  expect(res.status).toBe(200);
  return (body as ListPayload).tasks;
}

async function readDisk(dataFile: string): Promise<{ tasks: Task[] }> {
  const raw = await readFile(dataFile, "utf8");
  return JSON.parse(raw) as { tasks: Task[] };
}

/** Petición HTTP cruda (sin normalizar el path) para probar traversal y HEAD. */
function rawRequest(
  baseUrl: string,
  rawPath: string,
  options: { method?: string; headers?: OutgoingHttpHeaders; body?: string | Buffer } = {},
): Promise<{ status: number; headers: IncomingHttpHeaders; body: string }> {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: url.hostname,
        port: Number(url.port),
        path: rawPath,
        method: options.method ?? "GET",
        headers: options.headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("error", reject);
    if (options.body !== undefined) req.write(options.body);
    req.end();
  });
}

/**
 * Envía solo cabeceras declarando un `Content-Length` mayor que el límite,
 * sin escribir el cuerpo, para forzar la rama temprana de 413 del servidor.
 */
function declaredOversizePost(
  baseUrl: string,
  declaredLength: number,
  jar: CookieJar,
): Promise<{ status: number; headers: IncomingHttpHeaders; body: string }> {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    let settled = false;
    const req = http.request(
      {
        host: url.hostname,
        port: Number(url.port),
        path: "/api/tasks",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(declaredLength),
          Cookie: jar.header(),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => {
          if (settled) return;
          settled = true;
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("error", (error) => {
      if (!settled) reject(error);
    });
    req.flushHeaders();
  });
}

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop();
    if (server) await closeServer(server).catch(() => undefined);
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 25 }).catch(
        () => undefined,
      );
    }
  }
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Auth.js
// ---------------------------------------------------------------------------

describe("Auth.js — sesión, CSRF, cookies y logout", () => {
  it("GET /api/auth/session sin cookie devuelve null", async () => {
    const { baseUrl } = await setup();
    const jar = new CookieJar();

    const { res, body } = await getSession(baseUrl, jar);

    expect(res.status).toBe(200);
    // Auth.js emite `application/json` sin parámetro charset en sus respuestas Web.
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(body).toBeNull();
  });

  it("GET /api/auth/csrf devuelve un token y cookies HttpOnly/SameSite=Lax", async () => {
    const { baseUrl } = await setup();
    const jar = new CookieJar();

    const res = await authFetch(baseUrl, "/api/auth/csrf", jar, { method: "GET" });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const payload = (await res.json()) as { csrfToken?: unknown };
    expect(typeof payload.csrfToken).toBe("string");
    expect((payload.csrfToken as string).length).toBeGreaterThan(20);

    const setCookies = res.headers.getSetCookie();
    expect(setCookies.some((cookie) => cookie.startsWith("authjs.csrf-token="))).toBe(true);
    for (const cookie of setCookies) {
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).toMatch(/Path=\//i);
      expect(cookie).not.toMatch(/Secure/i); // servidor local sobre HTTP
    }
    expect(jar.has("authjs.csrf-token")).toBe(true);
  });

  it.skipIf(SKIP_LOGIN)("login correcto crea una sesión con user.name Jeimson, role owner y cookie HttpOnly/SameSite=Lax", async () => {
    const { baseUrl } = await setup();
    const jar = new CookieJar();

    const res = await login(baseUrl, jar);

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`${baseUrl}/#/panel`);
    expect(await res.text()).not.toMatch(/password|contraseña/i);

    const setCookies = res.headers.getSetCookie();
    const sessionCookie = setCookies.find((cookie) =>
      cookie.startsWith("authjs.session-token="),
    );
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);
    expect(sessionCookie).toMatch(/Path=\//i);
    expect(sessionCookie).not.toMatch(/Secure/i);
    expect(jar.has("authjs.session-token")).toBe(true);

    const { res: sessionRes, body: session } = await getSession(baseUrl, jar);
    expect(sessionRes.status).toBe(200);
    expect(session).toMatchObject({
      user: { name: "Jeimson", role: "owner" },
      role: "owner",
    });
    expect(typeof session?.expires).toBe("string");
    expect(Date.parse(session?.expires ?? "")).toBeGreaterThan(Date.now());
    expect(JSON.stringify(session)).not.toMatch(/password|contraseña/i);
  });

  it("login con contraseña incorrecta no crea sesión", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { baseUrl } = await setup();
    const jar = new CookieJar();

    const res = await login(baseUrl, jar, { password: "credencial-incorrecta-de-prueba" });

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("error=CredentialsSignin");
    expect(jar.has("session-token")).toBe(false);

    const { body: session } = await getSession(baseUrl, jar);
    expect(session).toBeNull();
    consoleError.mockRestore();
  });

  it("exige CSRF válido en el callback: sin token, token falso o sin cookie CSRF no inician sesión", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { baseUrl } = await setup();

    // Token ausente (pero con cookie CSRF obtenida antes).
    const jarMissing = new CookieJar();
    const missing = await login(baseUrl, jarMissing, { csrfToken: "" });
    expect(missing.status).toBe(302);
    expect(missing.headers.get("location")).toMatch(/error=(MissingCSRF|CSRF)/);
    expect(jarMissing.has("session-token")).toBe(false);
    expect((await getSession(baseUrl, jarMissing)).body).toBeNull();

    // Token que no coincide con el de la cookie.
    const jarMismatch = new CookieJar();
    const mismatched = await login(baseUrl, jarMismatch, {
      csrfToken: "token-csrf-invalido",
    });
    expect(mismatched.status).toBe(302);
    expect(mismatched.headers.get("location")).toMatch(/error=(MissingCSRF|CSRF)/);
    expect(jarMismatch.has("session-token")).toBe(false);
    expect((await getSession(baseUrl, jarMismatch)).body).toBeNull();

    // Sin cookie CSRF previa ni token.
    const jarNoCookie = new CookieJar();
    const noCookie = await postAuthForm(baseUrl, "/api/auth/callback/credentials", jarNoCookie, {
      username: "jeimson",
      password: TEST_PASSWORD ?? "",
      callbackUrl: `${baseUrl}/`,
    });
    expect(noCookie.status).toBe(302);
    expect(noCookie.headers.get("location")).toContain("error=MissingCSRF");
    expect(jarNoCookie.has("session-token")).toBe(false);
    expect((await getSession(baseUrl, jarNoCookie)).body).toBeNull();

    consoleError.mockRestore();
  });

  it.skipIf(SKIP_LOGIN)("logout invalida la sesión y elimina la cookie", async () => {
    const { baseUrl, jar } = await setupAuthed();
    expect((await getSession(baseUrl, jar)).body?.user?.name).toBe("Jeimson");

    const res = await logout(baseUrl, jar);

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`${baseUrl}/`);
    const cleared = res.headers.getSetCookie().find((cookie) =>
      cookie.startsWith("authjs.session-token="),
    );
    expect(cleared).toBeTruthy();
    expect(cleared).toMatch(/Max-Age=0/i);
    expect(jar.has("session-token")).toBe(false);
    expect((await getSession(baseUrl, jar)).body).toBeNull();

    const tasks = await send(`${baseUrl}/api/tasks`, "GET", undefined, { jar });
    expect(tasks.res.status).toBe(401);
    expect(tasks.body).toEqual({ error: "No autorizado" });
  });

  it.skipIf(SKIP_LOGIN)("una cookie de sesión manipulada se rechaza con 401", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { baseUrl, jar } = await setupAuthed();
    const token = jar.get("authjs.session-token");
    expect(token).toBeTruthy();

    const tampered = `${token?.slice(0, -4)}AAAA`;
    const { res, body } = await send(`${baseUrl}/api/tasks`, "GET", undefined, {
      headers: { Cookie: `authjs.session-token=${tampered}` },
    });

    expect(res.status).toBe(401);
    expect(body).toEqual({ error: "No autorizado" });
    consoleError.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// Protección de /api/tasks
// ---------------------------------------------------------------------------

describe("API /api/tasks — control de acceso", () => {
  it("sin sesión responde 401 en GET/POST/PATCH/DELETE y permite OPTIONS 204", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { baseUrl, dataFile } = await setup();

    const get = await send(`${baseUrl}/api/tasks`, "GET");
    expect(get.res.status).toBe(401);
    expect(get.body).toEqual({ error: "No autorizado" });
    expect(get.res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(get.res.headers.get("cache-control")).toBe("no-store");

    const getItem = await send(`${baseUrl}/api/tasks/cualquiera`, "GET");
    expect(getItem.res.status).toBe(401);
    expect(getItem.body).toEqual({ error: "No autorizado" });

    const post = await send(`${baseUrl}/api/tasks`, "POST", { title: "Sin sesión" });
    expect(post.res.status).toBe(401);
    expect(post.body).toEqual({ error: "No autorizado" });

    const patch = await send(`${baseUrl}/api/tasks/cualquiera`, "PATCH", { completed: true });
    expect(patch.res.status).toBe(401);
    expect(patch.body).toEqual({ error: "No autorizado" });

    const del = await send(`${baseUrl}/api/tasks/cualquiera`, "DELETE");
    expect(del.res.status).toBe(401);
    expect(del.body).toEqual({ error: "No autorizado" });

    const forged = await send(`${baseUrl}/api/tasks`, "GET", undefined, {
      headers: { Cookie: "authjs.session-token=invalida" },
    });
    expect(forged.res.status).toBe(401);

    const optionsCollection = await fetch(`${baseUrl}/api/tasks`, { method: "OPTIONS" });
    expect(optionsCollection.status).toBe(204);
    expect(optionsCollection.headers.get("allow")).toBe("GET, POST, OPTIONS");
    expect(await optionsCollection.text()).toBe("");

    const optionsItem = await fetch(`${baseUrl}/api/tasks/cualquiera`, { method: "OPTIONS" });
    expect(optionsItem.status).toBe(204);
    expect(optionsItem.headers.get("allow")).toBe("GET, PATCH, DELETE, OPTIONS");

    // Ninguna petición no autorizada debe crear el archivo de datos.
    await expect(readFile(dataFile, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    consoleError.mockRestore();
  });

  it.skipIf(SKIP_LOGIN)("con sesión rechaza Content-Type no JSON en POST/PATCH con 415", async () => {
    const { baseUrl, jar, dataFile } = await setupAuthed();

    const post = await send(`${baseUrl}/api/tasks`, "POST", JSON.stringify({ title: "x" }), {
      jar,
      headers: { "Content-Type": "text/plain" },
    });
    expect(post.res.status).toBe(415);
    expect(post.body).toEqual({
      error: "Content-Type no soportado: usa application/json",
    });

    const task = (await createTask(baseUrl, { title: "Válida" }, jar)).body.task;
    const patch = await send(
      `${baseUrl}/api/tasks/${task.id}`,
      "PATCH",
      JSON.stringify({ completed: true }),
      { jar, headers: { "Content-Type": "text/plain" } },
    );
    expect(patch.res.status).toBe(415);
    expect(patch.body).toEqual({
      error: "Content-Type no soportado: usa application/json",
    });

    expect((await readDisk(dataFile)).tasks).toEqual([task]);
  });

  it.skipIf(SKIP_LOGIN)("rechaza Origin y Sec-Fetch-Site de otro origen con 403 y acepta el mismo origen", async () => {
    const { baseUrl, jar } = await setupAuthed();

    const crossOrigin = await send(`${baseUrl}/api/tasks`, "GET", undefined, {
      jar,
      headers: { Origin: "http://evil.example" },
    });
    expect(crossOrigin.res.status).toBe(403);
    expect(crossOrigin.body).toEqual({ error: "Origen no permitido" });

    const crossSite = await send(`${baseUrl}/api/tasks`, "GET", undefined, {
      jar,
      headers: { "Sec-Fetch-Site": "cross-site" },
    });
    expect(crossSite.res.status).toBe(403);
    expect(crossSite.body).toEqual({ error: "Origen no permitido" });

    const sameOrigin = await send(`${baseUrl}/api/tasks`, "GET", undefined, {
      jar,
      headers: { Origin: baseUrl, "Sec-Fetch-Site": "same-origin" },
    });
    expect(sameOrigin.res.status).toBe(200);
    expect(sameOrigin.body).toEqual({ tasks: [] });
  });
});

// ---------------------------------------------------------------------------
// Tareas (con sesión)
// ---------------------------------------------------------------------------

describe.skipIf(SKIP_LOGIN)("API /api/tasks — integración HTTP y persistencia", () => {
  it("GET inicial devuelve una lista vacía y crea el archivo JSON en disco", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();

    const { res, body } = await send(`${baseUrl}/api/tasks`, "GET", undefined, { jar });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(body).toEqual({ tasks: [] });

    expect(await readDisk(dataFile)).toEqual({ tasks: [] });
  });

  it("POST crea una tarea con valores por defecto, forma exacta del Task y la persiste", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();

    const { res, body } = await createTask(
      baseUrl,
      { title: "  Preparar entrevista  " },
      jar,
    );

    expect(res.status).toBe(201);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");

    const task = body.task;
    expect(Object.keys(task).sort()).toEqual([
      "completed",
      "createdAt",
      "id",
      "notes",
      "priority",
      "title",
      "updatedAt",
    ]);
    expect(typeof task.id).toBe("string");
    expect(task.id.length).toBeGreaterThan(0);
    expect(task.title).toBe("Preparar entrevista");
    expect(task.notes).toBe("");
    expect(task.priority).toBe("media");
    expect(task.completed).toBe(false);
    expect(Number.isNaN(Date.parse(task.createdAt))).toBe(false);
    expect(task.createdAt).toBe(task.updatedAt);

    const list = await listTasks(baseUrl, jar);
    expect(list).toEqual([task]);

    const disk = await readDisk(dataFile);
    expect(disk.tasks).toEqual([task]);
  });

  it("POST respeta title, notes y priority válidos y recorta espacios", async () => {
    const { baseUrl, jar } = await setupAuthed();

    const { res, body } = await createTask(
      baseUrl,
      {
        title: "  Enviar CV  ",
        notes: "  Adjuntar carta  ",
        priority: "alta",
      },
      jar,
    );

    expect(res.status).toBe(201);
    expect(body.task.title).toBe("Enviar CV");
    expect(body.task.notes).toBe("Adjuntar carta");
    expect(body.task.priority).toBe("alta");
    expect(body.task.completed).toBe(false);
  });

  it("POST acepta los límites exactos (120 y 500 caracteres)", async () => {
    const { baseUrl, jar } = await setupAuthed();

    const title120 = "a".repeat(120);
    const notes500 = "n".repeat(500);

    const { res, body } = await createTask(baseUrl, { title: title120, notes: notes500 }, jar);

    expect(res.status).toBe(201);
    expect(body.task.title).toBe(title120);
    expect(body.task.notes).toBe(notes500);
  });

  it("POST rechaza un cuerpo que supera 100 KB con 413 sin crear la tarea", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();

    const declared = await declaredOversizePost(baseUrl, 150_000, jar);
    expect(declared.status).toBe(413);
    expect(declared.headers["content-type"]).toBe("application/json; charset=utf-8");
    expect(JSON.parse(declared.body)).toMatchObject({
      error: expect.stringMatching(/100 KB/),
    });

    // Cuerpo real de > 100 KB (Content-Length real).
    const bigPayload = JSON.stringify({ title: "Grande", notes: "x".repeat(110_000) });
    let realStatus: number | null = null;
    try {
      const response = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: { ...JSON_HEADERS, Cookie: jar.header() },
        body: bigPayload,
      });
      realStatus = response.status;
      if (response.status === 413) {
        expect(await response.json()).toMatchObject({
          error: expect.stringMatching(/100 KB/),
        });
      }
    } catch {
      // Con `Connection: close` algunos clientes reciben un reset de socket al
      // terminar de enviar el cuerpo; la rama declarada (arriba) ya verificó 413.
      realStatus = null;
    }
    if (realStatus !== null) expect(realStatus).toBe(413);

    expect(await listTasks(baseUrl, jar)).toEqual([]);
    expect((await readDisk(dataFile)).tasks).toEqual([]);
  });

  it.each([
    ["título vacío", { title: "" }, "title"],
    ["título solo con espacios", { title: "   \t  " }, "title"],
    ["título ausente", {}, "title"],
    ["título no textual", { title: 42 }, "title"],
    ["título de 121 caracteres", { title: "a".repeat(121) }, "title"],
    ["prioridad inválida", { title: "Ok", priority: "urgente" }, "priority"],
    ["prioridad no textual", { title: "Ok", priority: 3 }, "priority"],
    ["notas de 501 caracteres", { title: "Ok", notes: "n".repeat(501) }, "notes"],
    ["notas no textuales", { title: "Ok", notes: { a: 1 } }, "notes"],
    ["cuerpo array", [1, 2, 3], "body"],
    ["cuerpo cadena JSON", JSON.stringify("hola"), "body"],
  ])("POST rechaza %s con 400 y detalles (sin persistir nada)", async (_label, payload, field) => {
    const { baseUrl, dataFile, jar } = await setupAuthed();

    const { res, body } = await send(`${baseUrl}/api/tasks`, "POST", payload, { jar });

    expect(res.status).toBe(400);
    const error = body as ErrorPayload;
    expect(error.error).toBe("Datos inválidos");
    expect(error.details && Object.hasOwn(error.details, field)).toBe(true);
    expect(typeof error.details?.[field]).toBe("string");

    expect(await listTasks(baseUrl, jar)).toEqual([]);
    expect((await readDisk(dataFile)).tasks).toEqual([]);
  });

  it("POST rechaza JSON inválido, cuerpo vacío y JSON null con 400", async () => {
    const { baseUrl, jar } = await setupAuthed();

    const invalid = await send(`${baseUrl}/api/tasks`, "POST", '{"title": "roto"', { jar });
    expect(invalid.res.status).toBe(400);
    expect(invalid.body).toEqual({ error: "JSON inválido" });

    const empty = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { ...JSON_HEADERS, Cookie: jar.header() },
      body: "",
    });
    expect(empty.status).toBe(400);
    expect(await empty.json()).toEqual({ error: "JSON inválido" });

    const nullBody = await send(`${baseUrl}/api/tasks`, "POST", "null", { jar });
    expect(nullBody.res.status).toBe(400);
    expect(nullBody.body).toMatchObject({ error: "Datos inválidos" });
    expect((nullBody.body as ErrorPayload).details?.body).toEqual(expect.any(String));
  });

  it("GET /api/tasks/:id devuelve la tarea existente y 404 si no existe", async () => {
    const { baseUrl, jar } = await setupAuthed();
    const created = (await createTask(baseUrl, { title: "Buscar por id" }, jar)).body.task;

    const found = await send(`${baseUrl}/api/tasks/${created.id}`, "GET", undefined, { jar });
    expect(found.res.status).toBe(200);
    expect(found.body).toEqual({ task: created });

    const missing = await send(`${baseUrl}/api/tasks/no-existe`, "GET", undefined, { jar });
    expect(missing.res.status).toBe(404);
    expect(missing.body).toEqual({ error: "Tarea no encontrada" });
  });

  it("PATCH completa una tarea, conserva el resto de campos y avanza updatedAt", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();
    const created = (
      await createTask(baseUrl, { title: "Completar", notes: "nota", priority: "baja" }, jar)
    ).body.task;

    const { res, body } = await send(
      `${baseUrl}/api/tasks/${created.id}`,
      "PATCH",
      { completed: true },
      { jar },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const updated = (body as TaskPayload).task;
    expect(updated.id).toBe(created.id);
    expect(updated.completed).toBe(true);
    expect(updated.title).toBe("Completar");
    expect(updated.notes).toBe("nota");
    expect(updated.priority).toBe("baja");
    expect(updated.createdAt).toBe(created.createdAt);
    expect(Date.parse(updated.updatedAt)).toBeGreaterThan(Date.parse(created.updatedAt));

    expect((await readDisk(dataFile)).tasks[0]).toEqual(updated);
  });

  it("PATCH permite editar solo los campos enviados (parcial)", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();
    const created = (
      await createTask(baseUrl, { title: "Original", notes: "Notas", priority: "media" }, jar)
    ).body.task;

    const first = await send(
      `${baseUrl}/api/tasks/${created.id}`,
      "PATCH",
      { title: "  Nuevo título  " },
      { jar },
    );
    expect(first.res.status).toBe(200);
    const afterFirst = (first.body as TaskPayload).task;
    expect(afterFirst.title).toBe("Nuevo título");
    expect(afterFirst.notes).toBe("Notas");
    expect(afterFirst.priority).toBe("media");
    expect(afterFirst.completed).toBe(false);
    expect(Date.parse(afterFirst.updatedAt)).toBeGreaterThan(Date.parse(created.updatedAt));

    const second = await send(
      `${baseUrl}/api/tasks/${created.id}`,
      "PATCH",
      { notes: "Notas nuevas", priority: "alta" },
      { jar },
    );
    expect(second.res.status).toBe(200);
    const afterSecond = (second.body as TaskPayload).task;
    expect(afterSecond.title).toBe("Nuevo título");
    expect(afterSecond.notes).toBe("Notas nuevas");
    expect(afterSecond.priority).toBe("alta");
    expect(afterSecond.completed).toBe(false);
    expect(Date.parse(afterSecond.updatedAt)).toBeGreaterThan(Date.parse(afterFirst.updatedAt));

    expect((await readDisk(dataFile)).tasks[0]).toEqual(afterSecond);
  });

  it("PATCH rechaza body vacío, campos desconocidos y valores inválidos sin modificar la tarea", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();
    const created = (await createTask(baseUrl, { title: "Intacta", notes: "n" }, jar)).body.task;
    const url = `${baseUrl}/api/tasks/${created.id}`;

    const empty = await send(url, "PATCH", {}, { jar });
    expect(empty.res.status).toBe(400);
    expect((empty.body as ErrorPayload).details?.body).toEqual(expect.any(String));

    const unknown = await send(url, "PATCH", { foo: "bar" }, { jar });
    expect(unknown.res.status).toBe(400);
    expect((unknown.body as ErrorPayload).details?.body).toEqual(expect.any(String));

    const badCompleted = await send(url, "PATCH", { completed: "yes" }, { jar });
    expect(badCompleted.res.status).toBe(400);
    expect((badCompleted.body as ErrorPayload).details?.completed).toEqual(expect.any(String));

    const badTitle = await send(url, "PATCH", { title: "   " }, { jar });
    expect(badTitle.res.status).toBe(400);
    expect((badTitle.body as ErrorPayload).details?.title).toEqual(expect.any(String));

    const longTitle = await send(url, "PATCH", { title: "a".repeat(121) }, { jar });
    expect(longTitle.res.status).toBe(400);
    expect((longTitle.body as ErrorPayload).details?.title).toEqual(expect.any(String));

    const badNotes = await send(url, "PATCH", { notes: "n".repeat(501) }, { jar });
    expect(badNotes.res.status).toBe(400);
    expect((badNotes.body as ErrorPayload).details?.notes).toEqual(expect.any(String));

    const badPriority = await send(url, "PATCH", { priority: "critica" }, { jar });
    expect(badPriority.res.status).toBe(400);
    expect((badPriority.body as ErrorPayload).details?.priority).toEqual(expect.any(String));

    const nonObject = await send(url, "PATCH", JSON.stringify("texto"), { jar });
    expect(nonObject.res.status).toBe(400);
    expect((nonObject.body as ErrorPayload).details?.body).toEqual(expect.any(String));

    const invalidJson = await send(url, "PATCH", "{roto", { jar });
    expect(invalidJson.res.status).toBe(400);
    expect(invalidJson.body).toEqual({ error: "JSON inválido" });

    const disk = await readDisk(dataFile);
    expect(disk.tasks).toEqual([created]);
  });

  it("PATCH devuelve 404 si el id no existe", async () => {
    const { baseUrl, jar } = await setupAuthed();

    const { res, body } = await send(
      `${baseUrl}/api/tasks/id-inexistente`,
      "PATCH",
      { completed: true },
      { jar },
    );

    expect(res.status).toBe(404);
    expect(body).toEqual({ error: "Tarea no encontrada" });
  });

  it("DELETE elimina la tarea, la quita del disco y responde 404 al repetir", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();
    const first = (await createTask(baseUrl, { title: "Eliminar" }, jar)).body.task;
    const second = (await createTask(baseUrl, { title: "Conservar" }, jar)).body.task;

    const deleted = await send(`${baseUrl}/api/tasks/${first.id}`, "DELETE", undefined, { jar });
    expect(deleted.res.status).toBe(200);
    expect(deleted.res.headers.get("cache-control")).toBe("no-store");
    expect(deleted.body).toEqual({ task: first });

    expect(await listTasks(baseUrl, jar)).toEqual([second]);
    expect((await readDisk(dataFile)).tasks).toEqual([second]);

    const again = await send(`${baseUrl}/api/tasks/${first.id}`, "DELETE", undefined, { jar });
    expect(again.res.status).toBe(404);
    expect(again.body).toEqual({ error: "Tarea no encontrada" });

    const missing = await send(`${baseUrl}/api/tasks/no-existe`, "DELETE", undefined, { jar });
    expect(missing.res.status).toBe(404);
    expect(missing.body).toEqual({ error: "Tarea no encontrada" });
  });

  it("persistencia: POST/PATCH/DELETE y la sesión sobreviven a un reinicio del servidor con el mismo archivo", async () => {
    const { baseUrl, dataFile, publicDir, server, jar } = await setupAuthed();

    const taskA = (await createTask(baseUrl, { title: "Tarea A", priority: "alta" }, jar)).body
      .task;
    const taskB = (await createTask(baseUrl, { title: "Tarea B" }, jar)).body.task;

    const patched = await send(
      `${baseUrl}/api/tasks/${taskA.id}`,
      "PATCH",
      { title: "Tarea A editada", completed: true },
      { jar },
    );
    expect(patched.res.status).toBe(200);
    const taskAUpdated = (patched.body as TaskPayload).task;

    const removed = await send(`${baseUrl}/api/tasks/${taskB.id}`, "DELETE", undefined, { jar });
    expect(removed.res.status).toBe(200);

    const diskBeforeRestart = await readDisk(dataFile);
    expect(diskBeforeRestart).toEqual({ tasks: [taskAUpdated] });

    await closeServer(server);

    const restarted = await startServer({ dataFile, publicDir });
    const afterRestart = await listTasks(restarted.baseUrl, jar);
    expect(afterRestart).toEqual([taskAUpdated]);
    expect((await readDisk(dataFile)).tasks).toEqual([taskAUpdated]);
  });

  it("persistencia: acepta el formato legado (array plano), normaliza valores por defecto y reescribe en formato canónico", async () => {
    const dir = await makeTempDir();
    const dataFile = path.join(dir, "legacy", "tasks.json");
    await mkdir(path.dirname(dataFile), { recursive: true });
    await writeFile(
      dataFile,
      JSON.stringify([
        { id: "legacy-1", title: "  Tarea legada  " },
        { id: 7, title: "Numérica", notes: "n", priority: "rara", completed: "sí" },
        {
          id: "legacy-3",
          title: "Completa",
          notes: "ok",
          priority: "alta",
          completed: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
      ]),
      "utf8",
    );

    const { baseUrl, jar } = await setupAuthed({ dataFile });

    const tasks = await listTasks(baseUrl, jar);
    expect(tasks).toHaveLength(3);

    const byId = new Map(tasks.map((task) => [task.id, task]));
    expect(byId.get("legacy-1")).toMatchObject({
      id: "legacy-1",
      title: "Tarea legada",
      notes: "",
      priority: "media",
      completed: false,
      createdAt: "1970-01-01T00:00:00.000Z",
      updatedAt: "1970-01-01T00:00:00.000Z",
    });
    expect(byId.get("7")).toMatchObject({
      id: "7",
      title: "Numérica",
      notes: "n",
      priority: "media",
      completed: false,
    });
    expect(byId.get("legacy-3")).toMatchObject({
      priority: "alta",
      completed: true,
      createdAt: "2026-01-01T00:00:00.000Z",
    });

    const patched = await send(
      `${baseUrl}/api/tasks/legacy-1`,
      "PATCH",
      { completed: true },
      { jar },
    );
    expect(patched.res.status).toBe(200);

    const disk = await readDisk(dataFile);
    expect(Array.isArray(disk)).toBe(false);
    expect(disk.tasks).toHaveLength(3);
    expect(disk.tasks.find((task) => task.id === "legacy-1")?.completed).toBe(true);
  });

  it("persistencia: un JSON corrupto o con estructura inválida responde 500 sin sobrescribir el archivo", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const dir = await makeTempDir();
    const corruptFile = path.join(dir, "corrupt", "tasks.json");
    await mkdir(path.dirname(corruptFile), { recursive: true });
    const corruptContent = '{ "tasks": [ { roto';
    await writeFile(corruptFile, corruptContent, "utf8");

    const corrupt = await setupAuthed({ dataFile: corruptFile });
    const getCorrupt = await send(`${corrupt.baseUrl}/api/tasks`, "GET", undefined, {
      jar: corrupt.jar,
    });
    expect(getCorrupt.res.status).toBe(500);
    expect(getCorrupt.body).toEqual({ error: "Error interno del servidor" });

    const postCorrupt = await send(
      `${corrupt.baseUrl}/api/tasks`,
      "POST",
      { title: "No debe guardarse" },
      { jar: corrupt.jar },
    );
    expect(postCorrupt.res.status).toBe(500);
    expect(await readFile(corruptFile, "utf8")).toBe(corruptContent);

    const wrongFile = path.join(dir, "wrong", "tasks.json");
    await mkdir(path.dirname(wrongFile), { recursive: true });
    const wrongContent = JSON.stringify({ otraCosa: [] });
    await writeFile(wrongFile, wrongContent, "utf8");

    const wrong = await setupAuthed({ dataFile: wrongFile });
    const getWrong = await send(`${wrong.baseUrl}/api/tasks`, "GET", undefined, {
      jar: wrong.jar,
    });
    expect(getWrong.res.status).toBe(500);
    expect(getWrong.body).toEqual({ error: "Error interno del servidor" });
    expect(await readFile(wrongFile, "utf8")).toBe(wrongContent);

    consoleError.mockRestore();
  });

  it("concurrencia: varios POST simultáneos no pierden tareas ni dejan temporales", async () => {
    const { baseUrl, dataFile, jar } = await setupAuthed();
    const total = 15;

    const results = await Promise.all(
      Array.from({ length: total }, (_, index) =>
        createTask(baseUrl, { title: `Tarea concurrente ${index}`, priority: "media" }, jar),
      ),
    );

    expect(results.every(({ res }) => res.status === 201)).toBe(true);
    const ids = new Set(results.map(({ body }) => body.task.id));
    expect(ids.size).toBe(total);

    const list = await listTasks(baseUrl, jar);
    expect(list).toHaveLength(total);
    expect(new Set(list.map((task) => task.id))).toEqual(ids);

    const disk = await readDisk(dataFile);
    expect(disk.tasks).toHaveLength(total);
    expect(new Set(disk.tasks.map((task) => task.id))).toEqual(ids);

    const files = await readdir(path.dirname(dataFile));
    expect(files).toEqual(["tasks.json"]);
  });

  it("rutas desconocidas devuelven 404 JSON y métodos no permitidos 405 con Allow", async () => {
    const { baseUrl, jar } = await setupAuthed();
    const created = (await createTask(baseUrl, { title: "Métodos" }, jar)).body.task;

    for (const pathname of ["/api", "/api/desconocido", `/api/tasks/${created.id}/extra`]) {
      const { res, body } = await send(`${baseUrl}${pathname}`, "GET");
      expect(res.status).toBe(404);
      expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
      expect(body).toEqual({ error: "Ruta no encontrada" });
    }

    const putCollection = await send(`${baseUrl}/api/tasks`, "PUT", { title: "x" }, { jar });
    expect(putCollection.res.status).toBe(405);
    expect(putCollection.res.headers.get("allow")).toBe("GET, POST, OPTIONS");
    expect(putCollection.body).toEqual({ error: "Método no permitido" });

    const deleteCollection = await send(`${baseUrl}/api/tasks`, "DELETE", undefined, { jar });
    expect(deleteCollection.res.status).toBe(405);
    expect(deleteCollection.res.headers.get("allow")).toBe("GET, POST, OPTIONS");

    const postItem = await send(
      `${baseUrl}/api/tasks/${created.id}`,
      "POST",
      { title: "x" },
      { jar },
    );
    expect(postItem.res.status).toBe(405);
    expect(postItem.res.headers.get("allow")).toBe("GET, PATCH, DELETE, OPTIONS");
    expect(postItem.body).toEqual({ error: "Método no permitido" });

    const putItem = await send(
      `${baseUrl}/api/tasks/${created.id}`,
      "PUT",
      { title: "x" },
      { jar },
    );
    expect(putItem.res.status).toBe(405);
    expect(putItem.res.headers.get("allow")).toBe("GET, PATCH, DELETE, OPTIONS");

    const optionsCollection = await fetch(`${baseUrl}/api/tasks`, { method: "OPTIONS" });
    expect(optionsCollection.status).toBe(204);
    expect(optionsCollection.headers.get("allow")).toBe("GET, POST, OPTIONS");
    expect(await optionsCollection.text()).toBe("");

    const optionsItem = await fetch(`${baseUrl}/api/tasks/${created.id}`, { method: "OPTIONS" });
    expect(optionsItem.status).toBe(204);
    expect(optionsItem.headers.get("allow")).toBe("GET, PATCH, DELETE, OPTIONS");

    // Las rutas de API con segmentos codificados inválidos responden 400 JSON.
    const malformed = await rawRequest(baseUrl, "/api/tasks/%E0%A4%A");
    expect(malformed.status).toBe(400);
    expect(JSON.parse(malformed.body)).toEqual({ error: "Ruta inválida" });
  });
});

// ---------------------------------------------------------------------------
// Estáticos y seguridad
// ---------------------------------------------------------------------------

describe("Servidor HTTP — estáticos, fallback SPA y seguridad", () => {
  async function setupWithPublic(): Promise<{
    baseUrl: string;
    dir: string;
    publicDir: string;
    secret: string;
  }> {
    const dir = await makeTempDir();
    const publicDir = path.join(dir, "public");
    await mkdir(path.join(publicDir, "assets"), { recursive: true });
    const indexHtml = '<!doctype html><html lang="es"><body><div id="root">SPA OK</div></body></html>';
    await writeFile(path.join(publicDir, "index.html"), indexHtml, "utf8");
    await writeFile(path.join(publicDir, "assets", "app.js"), 'console.log("hola");\n', "utf8");
    await writeFile(path.join(publicDir, "assets", "style.css"), "body{color:#fff}\n", "utf8");
    const secret = "SECRETO-FUERA-DE-PUBLIC";
    await writeFile(path.join(dir, "secret.txt"), secret, "utf8");

    const { baseUrl } = await setup({ publicDir });
    return { baseUrl, dir, publicDir, secret };
  }

  it("sirve index.html, assets con su Content-Type y aplica fallback SPA", async () => {
    const { baseUrl } = await setupWithPublic();

    const root = await fetch(`${baseUrl}/`);
    expect(root.status).toBe(200);
    expect(root.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(root.headers.get("cache-control")).toBe("no-cache");
    expect(await root.text()).toContain("SPA OK");

    const js = await fetch(`${baseUrl}/assets/app.js`);
    expect(js.status).toBe(200);
    expect(js.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(js.headers.get("content-length")).toBe(String(Buffer.byteLength('console.log("hola");\n')));
    expect(await js.text()).toBe('console.log("hola");\n');
    expect(js.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");

    const css = await fetch(`${baseUrl}/assets/style.css`);
    expect(css.status).toBe(200);
    expect(css.headers.get("content-type")).toBe("text/css; charset=utf-8");

    const spa = await fetch(`${baseUrl}/panel/cualquier/ruta?x=1`);
    expect(spa.status).toBe(200);
    expect(spa.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await spa.text()).toContain("SPA OK");

    const head = await rawRequest(baseUrl, "/assets/app.js", { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.headers["content-type"]).toBe("text/javascript; charset=utf-8");
    expect(head.headers["content-length"]).toBe("21");
    expect(head.body).toBe("");
  });

  it.skipIf(SKIP_LOGIN)("mantiene la API de tareas separada de los estáticos y protegida por sesión", async () => {
    const { baseUrl } = await setupWithPublic();

    const unauth = await fetch(`${baseUrl}/api/tasks`);
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(await unauth.json()).toEqual({ error: "No autorizado" });

    const jar = new CookieJar();
    expect((await login(baseUrl, jar)).status).toBe(302);

    const api = await fetch(`${baseUrl}/api/tasks`, {
      headers: { Accept: "application/json", Cookie: jar.header() },
    });
    expect(api.status).toBe(200);
    expect(api.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(await api.json()).toEqual({ tasks: [] });

    const postRoot = await fetch(`${baseUrl}/`, { method: "POST" });
    expect(postRoot.status).toBe(405);
    expect(postRoot.headers.get("allow")).toBe("GET, HEAD");
    expect(postRoot.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(await postRoot.json()).toEqual({ error: "Método no permitido" });

    const putAsset = await fetch(`${baseUrl}/assets/app.js`, { method: "PUT" });
    expect(putAsset.status).toBe(405);
    expect(putAsset.headers.get("allow")).toBe("GET, HEAD");
  });

  it.skipIf(SKIP_LOGIN)("bloquea path traversal (400/403) y nunca sirve archivos fuera de publicDir", async () => {
    const { baseUrl, secret } = await setupWithPublic();
    const jar = new CookieJar();
    expect((await login(baseUrl, jar)).status).toBe(302);

    const traversalPaths = [
      "/../secret.txt",
      "/%2e%2e/secret.txt",
      "/..%2fsecret.txt",
      "/assets/..%2f..%2fsecret.txt",
      "/assets/%2e%2e/%2e%2e/secret.txt",
    ];

    for (const rawPath of traversalPaths) {
      const response = await rawRequest(baseUrl, rawPath);
      expect(response.status).toBe(403);
      expect(response.body).not.toContain(secret);
      expect(response.body).not.toContain("SECRETO");
    }

    const invalidEncoding = await rawRequest(baseUrl, "/%E0%A4%A");
    expect(invalidEncoding.status).toBe(400);
    expect(invalidEncoding.body).toBe("Solicitud inválida");

    const nullByte = await rawRequest(baseUrl, "/assets/app.js%00.txt");
    expect(nullByte.status).toBe(400);
    expect(nullByte.body).toBe("Solicitud inválida");

    // La API tampoco debe resolver traversal hacia archivos fuera de publicDir:
    // con sesión, el id resultante no existe como tarea (404) y nunca expone el archivo.
    const apiTraversal = await rawRequest(baseUrl, "/api/tasks/..%2f..%2fsecret.txt", {
      headers: { Cookie: jar.header() },
    });
    expect(apiTraversal.status).toBe(404);
    expect(apiTraversal.body).not.toContain(secret);
    expect(apiTraversal.body).not.toContain("SECRETO");
  });

  it("sin index.html devuelve 404 con una pista para ejecutar npm run build", async () => {
    const { baseUrl } = await setup();

    const root = await fetch(`${baseUrl}/`);
    expect(root.status).toBe(404);
    expect(root.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const html = await root.text();
    expect(html).toContain("404 - Frontend no compilado");
    expect(html).toContain("npm run build");

    const spa = await fetch(`${baseUrl}/cualquier/ruta`);
    expect(spa.status).toBe(404);
    expect(await spa.text()).toContain("Frontend no compilado");
  });
});
