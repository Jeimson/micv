/**
 * Cliente HTTP tipado para la autenticación (Auth.js en `/api/auth/*`).
 * - La sesión viaja en cookies del mismo origen (`credentials: "same-origin"`).
 * - Las credenciales solo se envían al servidor: nunca se guardan en el navegador.
 */

export interface SessionUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
}

export interface Session {
  user: SessionUser;
  expires?: string;
  role?: string | null;
}

export class AuthApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
  }
}

const AUTH_BASE = "/api/auth";
const SESSION_URL = `${AUTH_BASE}/session`;
const CSRF_URL = `${AUTH_BASE}/csrf`;
const CREDENTIALS_URL = `${AUTH_BASE}/callback/credentials`;
const SIGNOUT_URL = `${AUTH_BASE}/signout`;

const CONNECTION_ERROR =
  "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const INVALID_CREDENTIALS_ERROR =
  "Usuario o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.";
const SESSION_START_ERROR =
  "No se pudo iniciar la sesión. Recarga la página e inténtalo de nuevo.";
const SIGNOUT_ERROR = "No se pudo cerrar la sesión. Inténtalo de nuevo.";
const UNEXPECTED_ERROR = "Ocurrió un error inesperado. Inténtalo de nuevo.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Lee el cuerpo como JSON sin fallar con respuestas HTML, vacías o 204. */
async function readPayload(response: Response): Promise<unknown> {
  try {
    if (typeof response.text === "function") {
      const raw = await response.text();
      if (!raw) return null;
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        return null;
      }
    }
    if (typeof response.json === "function") {
      return (await response.json()) as unknown;
    }
  } catch {
    return null;
  }
  return null;
}

function isOk(response: Response): boolean {
  if (typeof response.ok === "boolean") return response.ok;
  const status = typeof response.status === "number" ? response.status : 0;
  return status >= 200 && status < 300;
}

function statusOf(response: Response): number {
  return typeof response.status === "number" ? response.status : 0;
}

function isRedirectStatus(status: number): boolean {
  return status >= 300 && status < 400;
}

/** Extrae un mensaje legible de un error JSON del servidor, si lo hay. */
function serverMessage(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  const candidate =
    typeof payload.error === "string"
      ? payload.error
      : typeof payload.message === "string"
        ? payload.message
        : null;
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (trimmed.length === 0 || trimmed.length > 240) return null;
  return trimmed;
}

function currentHref(): string {
  if (
    typeof window !== "undefined" &&
    window.location &&
    typeof window.location.href === "string"
  ) {
    return window.location.href;
  }
  return "/";
}

async function request(
  url: string,
  init: RequestInit,
): Promise<{ response: Response; payload: unknown; status: number }> {
  let response: Response;
  try {
    response = await fetch(url, { credentials: "same-origin", ...init });
  } catch {
    throw new AuthApiError(CONNECTION_ERROR, 0);
  }
  const payload = await readPayload(response);
  return { response, payload, status: statusOf(response) };
}

/**
 * Normaliza la sesión de Auth.js: exige `user` con nombre o correo.
 * Conserva el resto de campos del servidor sin añadir claves vacías.
 */
function normalizeSession(payload: unknown): Session | null {
  if (!isRecord(payload)) return null;
  const user = payload.user;
  if (!isRecord(user)) return null;

  const hasName = typeof user.name === "string" && user.name.trim().length > 0;
  const hasEmail = typeof user.email === "string" && user.email.trim().length > 0;
  if (!hasName && !hasEmail) return null;

  const session: Session = { user: user as unknown as SessionUser };
  if (typeof payload.expires === "string") session.expires = payload.expires;
  if (typeof payload.role === "string") session.role = payload.role;
  return session;
}

/** GET `/api/auth/session` → sesión actual o `null` si no hay usuario autenticado. */
export async function getSession(): Promise<Session | null> {
  const { response, payload } = await request(SESSION_URL, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!isOk(response)) return null;
  return normalizeSession(payload);
}

/** GET `/api/auth/csrf` → token CSRF para las peticiones POST de Auth.js. */
export async function getCsrfToken(): Promise<string> {
  const { response, payload, status } = await request(CSRF_URL, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const token =
    isRecord(payload) && typeof payload.csrfToken === "string" ? payload.csrfToken : "";
  if (!isOk(response) || token.length === 0) {
    throw new AuthApiError(serverMessage(payload) ?? SESSION_START_ERROR, status);
  }
  return token;
}

function postForm(
  url: string,
  fields: Record<string, string>,
): Promise<{ response: Response; payload: unknown; status: number }> {
  const body = new URLSearchParams(fields);
  return request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
  });
}

/**
 * Inicia sesión con credenciales:
 * 1. Obtiene el token CSRF.
 * 2. Envía el formulario a `/api/auth/callback/credentials`.
 * 3. Verifica llamando a `getSession()` que la cookie de sesión quedó activa.
 */
export async function signIn(username: string, password: string): Promise<Session> {
  const csrfToken = await getCsrfToken();
  const { response, payload, status } = await postForm(CREDENTIALS_URL, {
    csrfToken,
    username,
    password,
    callbackUrl: currentHref(),
    json: "true",
  });

  if (!isOk(response) && !isRedirectStatus(status)) {
    const message = serverMessage(payload);
    if (message) throw new AuthApiError(message, status);
    // Sin mensaje del servidor: comprobamos si la sesión se creó de todos modos.
    const session = await getSession();
    if (session) return session;
    throw new AuthApiError(
      status >= 500 ? SESSION_START_ERROR : INVALID_CREDENTIALS_ERROR,
      status,
    );
  }

  const session = await getSession();
  if (!session) {
    throw new AuthApiError(INVALID_CREDENTIALS_ERROR, status >= 400 ? status : 401);
  }
  return session;
}

/**
 * Cierra la sesión:
 * 1. Obtiene el token CSRF.
 * 2. Envía el formulario a `/api/auth/signout`.
 * 3. Verifica con `getSession()` que ya no hay sesión activa.
 */
export async function signOut(): Promise<void> {
  // El status del POST no es fiable: Auth.js responde con un 302 que el
  // navegador sigue automáticamente (la URL final puede devolver 404/405) y,
  // con `redirect: "manual"`, la respuesta sería un `opaqueredirect` sin status.
  // La única fuente fiable de que la sesión terminó es `getSession()`.
  try {
    const csrfToken = await getCsrfToken();
    await postForm(SIGNOUT_URL, {
      csrfToken,
      callbackUrl: currentHref(),
      json: "true",
    });
  } catch {
    // El fallo del POST/CSRF no decide por sí solo: se verifica la sesión real
    // y solo se informa de error si sigue activa o no se puede comprobar.
  }

  let session: Session | null;
  try {
    session = await getSession();
  } catch {
    throw new AuthApiError(SIGNOUT_ERROR, 0);
  }
  if (session) {
    throw new AuthApiError(SIGNOUT_ERROR, 500);
  }
}

/** Nombre visible de la sesión (nombre del usuario o, si falta, su correo). */
export function getSessionDisplayName(session: Session | null): string {
  const name = session?.user?.name;
  if (typeof name === "string" && name.trim().length > 0) return name.trim();
  const email = session?.user?.email;
  if (typeof email === "string" && email.trim().length > 0) return email.trim();
  return "Sesión activa";
}

/** Extrae un mensaje legible de cualquier error de autenticación capturado. */
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof AuthApiError) return error.message;
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return UNEXPECTED_ERROR;
}
