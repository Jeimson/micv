/**
 * Punto de entrada del servidor de producción.
 *
 * Arranca `createAppServer()` (API `/api/*` + estáticos de `dist/` con fallback
 * SPA) en `PORT || 3001` y `HOST || "127.0.0.1"` (solo local por defecto; usa
 * `HOST=0.0.0.0` bajo tu responsabilidad para exponerlo en red), y cierra
 * ordenadamente con `SIGINT`/`SIGTERM`.
 *
 * @module server/index
 */
import { createAppServer } from "./app.mjs";

const DEFAULT_PORT = 3001;
const DEFAULT_HOST = "127.0.0.1";

function parsePort(rawPort) {
  if (rawPort === undefined || rawPort === null || String(rawPort).trim() === "") {
    return DEFAULT_PORT;
  }
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(
      `[server] PORT inválido: "${rawPort}". Debe ser un entero entre 0 y 65535.`,
    );
    process.exit(1);
  }
  return port;
}

const port = parsePort(process.env.PORT);
const host = process.env.HOST || DEFAULT_HOST;

const server = createAppServer();

server.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    console.error(`[server] El puerto ${port} ya está en uso en ${host}.`);
  } else {
    console.error("[server] Error del servidor:", error);
  }
  process.exit(1);
});

server.listen(port, host, () => {
  const address = server.address();
  const actualPort =
    address && typeof address === "object" ? address.port : port;
  const shownHost = host === "0.0.0.0" || host === "::" ? "localhost" : host;
  console.log(`[server] Servidor listo en http://${shownHost}:${actualPort}`);
  console.log(`[server] API de tareas: http://${shownHost}:${actualPort}/api/tasks`);
  console.log(
    "[server] Frontend estático: dist/ (ejecuta `npm run build` si aún no existe)",
  );
});

let shuttingDown = false;

/**
 * Cierre ordenado ante señales del sistema.
 *
 * @param {string} signal
 */
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] ${signal} recibido, cerrando servidor...`);

  const forceExit = setTimeout(() => {
    console.error("[server] El cierre tardó demasiado; forzando salida.");
    process.exit(1);
  }, 5000);
  forceExit.unref();

  if (typeof server.closeIdleConnections === "function") {
    server.closeIdleConnections();
  }

  server.close((error) => {
    clearTimeout(forceExit);
    if (error) {
      console.error("[server] Error al cerrar el servidor:", error);
      process.exit(1);
    }
    console.log("[server] Servidor cerrado correctamente.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
