import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Monta la API local de tareas (`/api/*`) dentro del servidor de desarrollo de
 * Vite, reutilizando el mismo handler que usa el servidor de producción
 * (`server/app.mjs`). Así `npm run dev` levanta frontend + API en un solo paso.
 */
function tasksApiPlugin(): Plugin {
  let handlerPromise: Promise<
    (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => void | Promise<void>
  > | null = null;

  return {
    name: "local-tasks-api",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? "").split("?")[0];
        if (pathname !== "/api" && !pathname.startsWith("/api/")) return next();

        handlerPromise ??= import("./server/app.mjs").then(({ createApiHandler }) =>
          createApiHandler(),
        );

        handlerPromise
          .then((handler) => handler(req, res))
          .catch((error: unknown) => {
            handlerPromise = null; // Permite reintentar el import en la próxima petición.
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
  plugins: [react(), tailwindcss(), tasksApiPlugin()],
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
