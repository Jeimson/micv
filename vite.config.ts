import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

type ApiHandler = (
  req: import("node:http").IncomingMessage,
  res: import("node:http").ServerResponse,
) => void | Promise<void>;

interface ApiHandlers {
  tasks: ApiHandler;
  auth: ApiHandler;
}

/**
 * Monta Auth.js (`/api/auth/*`) y la API de tareas (`/api/tasks*`) dentro del
 * servidor de desarrollo de Vite, reutilizando los mismos handlers que usa el
 * servidor de producción (`server/app.mjs`). `npm run dev` levanta todo junto.
 */
function localApiPlugin(): Plugin {
  let handlersPromise: Promise<ApiHandlers> | null = null;

  return {
    name: "local-tasks-api",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? "").split("?")[0];
        if (pathname !== "/api" && !pathname.startsWith("/api/")) return next();

        handlersPromise ??= import("./server/app.mjs").then(
          ({ createApiHandler, createAuthHandler }) => ({
            tasks: createApiHandler(),
            auth: createAuthHandler(),
          }),
        );

        handlersPromise
          .then((handlers) =>
            pathname.startsWith("/api/auth/") ? handlers.auth(req, res) : handlers.tasks(req, res),
          )
          .catch((error: unknown) => {
            handlersPromise = null; // Permite reintentar el import en la próxima petición.
            console.error("[tasks-api] Error inesperado:", error);
            if (!res.headersSent) {
              res.statusCode = 500;
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Cache-Control", "no-store");
            }
            res.end(JSON.stringify({ error: "No se pudo procesar la petición" }));
          });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    target: "es2022",
    sourcemap: false,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["tests/**/*.{test,spec}.{ts,tsx,js,mjs}"],
    restoreMocks: true,
    clearMocks: true,
    testTimeout: 15_000,
    hookTimeout: 15_000,
  },
});
