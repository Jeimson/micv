# CV Web — Jeimson Lanz Almedo · Desarrollador Full Stack

Página web de currículum ultra moderna (modo **claro/oscuro**, responsive y accesible) construida con **React 19 + TypeScript + Tailwind CSS v4 + Vite**, con un **panel privado protegido con Auth.js**.

## Qué incluye

- **CV público** (`#/`): perfil orientado a resultados, experiencia con logros medibles, proyectos destacados, habilidades, formación, idiomas, referencias y contacto. Optimizado para reclutadores humanos y filtros ATS, sin inventar métricas.
- **Alternador de tema** en la cabecera (claro/oscuro), con preferencia persistida y respeto a `prefers-color-scheme` y `prefers-reduced-motion`.
- **Panel privado** (`#/panel`), accesible solo tras iniciar sesión, con tres secciones en este orden:
  1. **Gestión de postulaciones** — CRUD de tareas (crear, listar, completar, editar, eliminar), filtros y persistencia JSON real vía API REST.
  2. **Coincidencia ATS** — matriz de palabras clave del puesto con evidencia verificable del CV.
  3. **Preparación de entrevistas** — pitch de 30 segundos, guía STAR, 14 respuestas filtrables/copiables y preguntas para el entrevistador.
- **Impresión / PDF**: botón «Descargar CV» con hoja de estilos de impresión dedicada.

> El CV público **no muestra** la matriz ATS ni el banco de entrevistas: ambos viven dentro del panel autenticado.

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), lucide-react |
| Build / dev | Vite 8 |
| Backend | Node.js nativo (`node:http`, `node:fs/promises`, `node:crypto`), ESM `.mjs` |
| Autenticación | **Auth.js** (`@auth/core`), proveedor Credentials, sesión JWT cifrada |
| Persistencia | `data/tasks.json` (escritura atómica y serializada) |
| Testing | Vitest 5, Testing Library, user-event, jsdom |

## Inicio rápido

```bash
npm install

# Desarrollo: frontend + Auth.js + API de tareas en un solo proceso
npm run dev            # http://localhost:5173

# Producción: compilar y servir con el servidor Node (estáticos + API)
npm run build
npm start              # http://127.0.0.1:3001  (PORT configurable)
```

| Script | Descripción |
| --- | --- |
| `npm run dev` | Vite con middleware que monta `/api/auth/*` y `/api/tasks*`. |
| `npm run build` | `tsc --noEmit` + build de producción en `dist/`. |
| `npm start` | Servidor Node: estáticos de `dist/`, fallback SPA, Auth.js y API. |
| `npm run typecheck` | Verificación de tipos TypeScript. |
| `npm test` | 67 pruebas de integración (Auth.js, API, persistencia, panel y CV). |
| `npm run verify` | `typecheck` + `test` + `build`. |

Variables de entorno:

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `PORT` | `3001` | Puerto del servidor de producción. |
| `HOST` | `127.0.0.1` | Solo local; usa `0.0.0.0` únicamente tras proxy/VPN. |
| `TASKS_FILE` | `data/tasks.json` | Archivo de persistencia de tareas. |
| `AUTH_SECRET` | `data/.auth-secret` | Secreto para cifrar los JWT de Auth.js (ignorado por Git). |
| `AUTH_SECRET_FILE` | — | Ruta alternativa al archivo del secreto. |
| `TEST_PASSWORD` | `data/.test-password` | Credencial de prueba para la suite de autenticación (archivo ignorado por Git); sin ella esas pruebas se omiten. |

## Autenticación (Auth.js)

El panel usa el proveedor **Credentials** de Auth.js sobre `/api/auth/*`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/auth/csrf` | Token CSRF + cookies `authjs.csrf-token` y `authjs.callback-url`. |
| `POST` | `/api/auth/callback/credentials` | Login form-urlencoded: `csrfToken`, `username`, `password`, `callbackUrl`. Crea la cookie `authjs.session-token`. |
| `GET` | `/api/auth/session` | `null` sin sesión; con sesión devuelve `user.name = "Jeimson"` y `role = "owner"`. |
| `POST` | `/api/auth/signout` | Cierra la sesión (requiere CSRF). |
| `GET` | `/api/auth/providers` | Proveedores disponibles. |

- Usuario configurado: **`jeimson`**. La contraseña **no se guarda en claro**: se verifica con `scrypt` + sal aleatoria y comparación `timingSafeEqual`. Por seguridad no se documenta en este repositorio público.
- La sesión es un **JWT cifrado** con `AUTH_SECRET` (8 h de validez); las cookies son `HttpOnly` y `SameSite=Lax`.
- Todas las rutas `/api/tasks*` exigen sesión: sin cookie responden `401 { "error": "No autorizado" }`. `OPTIONS` sigue disponible para preflight.
- Auth.js incluye protección CSRF en las mutaciones; además, la API exige `Content-Type: application/json` y rechaza orígenes cruzados.

## API de tareas (autenticada)

Recurso: `/api/tasks`. Respuestas JSON (`charset=utf-8`, `Cache-Control: no-store`).

```ts
type Task = {
  id: string;
  title: string;                       // 1..120 caracteres
  notes: string;                       // 0..500 caracteres, por defecto ""
  priority: "alta" | "media" | "baja"; // por defecto "media"
  completed: boolean;                  // por defecto false
  createdAt: string;                   // ISO 8601
  updatedAt: string;                   // ISO 8601
};
```

| Método | Ruta | Respuesta |
| --- | --- | --- |
| `GET` | `/api/tasks` | `200 { tasks: Task[] }` |
| `GET` | `/api/tasks/:id` | `200 { task: Task }` · `404` |
| `POST` | `/api/tasks` `{ title, notes?, priority? }` | `201 { task: Task }` · `400 { error, details }` |
| `PATCH` | `/api/tasks/:id` `{ title?, notes?, priority?, completed? }` | `200 { task: Task }` · `400` · `404` |
| `DELETE` | `/api/tasks/:id` | `200 { task: Task }` · `404` |

Otros códigos: `401` sin sesión, `405` método no permitido (`Allow`), `413` cuerpo >100 KB, `415` `Content-Type` no JSON, `403` origen no permitido, `400` JSON inválido, `500` error interno sin filtrar detalles.

## Seguridad y alcance

- El servidor escucha por defecto en `127.0.0.1`. Si se expone con `HOST=0.0.0.0`, hazlo **solo** detrás de HTTPS con proxy y control de acceso: no hay rate limiting en el login, y un JWT copiado sigue válido hasta su expiración (8 h) aunque se cierre la sesión en el navegador.
- `data/.auth-secret` y los archivos `.env*` están en `.gitignore`. En despliegue, define `AUTH_SECRET` como variable de entorno.
- Las credenciales de acceso son personales: no las compartas ni las versiones.

## Estructura del proyecto

```text
.opencode/agents/        Subagentes personalizados (frontend, backend, testing)
data/tasks.json          Persistencia JSON local de tareas (semilla incluida)
data/.auth-secret        Secreto Auth.js (ignorado por Git)
public/                  Foto de perfil y favicon
server/
  auth.mjs               Config Auth.js, hash scrypt, adaptador Node ↔ Web
  app.mjs                Rutas /api/auth/*, API tareas protegida, estáticos
  index.mjs              Arranque del servidor de producción
src/
  data/cv.ts             Fuente de verdad del contenido del CV
  data/interview.ts      Preguntas y respuestas de entrevista (STAR)
  lib/authApi.ts         Cliente HTTP de Auth.js
  hooks/useSession.ts    Estado de sesión
  hooks/useTasks.ts      Estado y operaciones de tareas
  components/panel/      Login, panel y secciones privadas (ATS y entrevista)
  components/cv/         Secciones públicas del CV y UI reutilizable
tests/                   Pruebas de integración y revisión de código
vite.config.ts           React + Tailwind + middleware /api + configuración Vitest
```

## Contenido y decisiones editoriales

- Todo el contenido proviene del PDF `CV JEIMSON 2026 P.pdf` y fue reescrito para relevancia ATS, claridad y foco en resultados. **No se inventaron métricas, clientes ni tecnologías.**
- Se conservaron los avances reales tal como aparecen en el PDF (por ejemplo, «ambos módulos alcanzaron un 50 % de avance» en la Intranet de Compras y RRHH).
- Se omitieron datos personales no laborales y sensibles frente a filtros automáticos (fecha de nacimiento, estado civil, hijos y dirección exacta), conservando ciudad, estado y país.
- Las referencias incluyen los datos del CV original; si el sitio se publica, se recomienda autorización expresa o sustituirlas por «disponibles a solicitud».
- «React» aparece en el CV original dentro de las tecnologías de frontend; las respuestas de entrevista no exageran años de experiencia con el framework.

## Subagentes de OpenCode

En `.opencode/agents/` hay tres subagentes (`mode: subagent`) con permisos acotados por rutas:

| Agente | Archivos que posee | Rol |
| --- | --- | --- |
| `frontend.md` | `src/**`, `public/**` | React 19, TypeScript, Tailwind v4, dark/light mode, panel y animaciones. |
| `backend.md` | `server/**`, `data/**` | Auth.js, API REST en Node nativo, persistencia JSON y servidor estático. |
| `testing.md` | `tests/**` | QA: pruebas de autenticación, API, panel y revisión de código. |

Frontend y backend se delegaron en paralelo; `testing` revisó la integración al finalizar.

## Nota sobre MCPs

No había servidores MCP de React ni de frontend design conectados en el entorno; el diseño y las buenas prácticas se aplicaron desde las instrucciones de los subagentes y se verificaron con el navegador integrado y Lighthouse (100/100/100 en ambos temas).
