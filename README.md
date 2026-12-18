# CV Web — Jeimson Lanz Almedo · Desarrollador Full Stack

Página web de currículum ultra moderna (modo oscuro, responsive, accesible) construida con **React 19 + TypeScript + Tailwind CSS v4 + Vite**, que incluye:

- **CV optimizado para ATS y reclutadores humanos**: perfil orientado a resultados, experiencia con logros medibles, proyectos destacados, habilidades agrupadas, palabras clave y matriz de relevancia para el puesto de Desarrollador Full Stack.
- **Preparación de entrevistas**: pitch de 30 segundos, 14 respuestas estructuradas con método STAR (filtrables por categoría y copiables) y preguntas para el entrevistador.
- **Panel de postulaciones (`#/panel`)**: gestor de tareas completo (crear, listar, completar, editar y eliminar) con persistencia real en un archivo JSON local mediante una API REST en Node.js nativo, sin dependencias de backend.
- **Impresión / PDF**: botón «Descargar CV» con hoja de estilos de impresión dedicada.

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), lucide-react |
| Build / dev | Vite 8 |
| Backend | Node.js nativo (`node:http`, `node:fs/promises`, `node:crypto`), ESM `.mjs`, sin dependencias externas |
| Persistencia | `data/tasks.json` (escritura atómica y serializada) |
| Testing | Vitest 5, Testing Library, user-event, jsdom |

## Inicio rápido

```bash
npm install

# Desarrollo: frontend + API de tareas en un solo proceso (Vite monta /api)
npm run dev            # http://localhost:5173

# Producción: compilar y servir con el servidor Node (estáticos + API)
npm run build
npm start              # http://localhost:3001  (PORT configurable)
```

Scripts disponibles:

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo Vite con la API `/api/*` integrada vía middleware. |
| `npm run build` | `tsc --noEmit` + build de producción en `dist/`. |
| `npm start` | Servidor de producción Node: estáticos de `dist/`, fallback SPA y API. |
| `npm run typecheck` | Verificación de tipos TypeScript. |
| `npm test` | 49 pruebas de integración (API, persistencia, panel de tareas y render del CV). |
| `npm run verify` | `typecheck` + `test` + `build`. |

Variables de entorno del servidor: `PORT` (por defecto `3001`), `HOST` (por defecto `127.0.0.1`, solo acceso local), `TASKS_FILE` (por defecto `data/tasks.json`).

### Seguridad y alcance del panel

El panel de tareas es una herramienta local para uso personal: **no tiene autenticación de usuarios**. Por eso el servidor escucha por defecto solo en `127.0.0.1`. Si necesitas exponerlo en red (`HOST=0.0.0.0`), hazlo solo detrás de un proxy con autenticación o VPN.

Endurecimiento aplicado a la API: las mutaciones (`POST`/`PATCH`) exigen `Content-Type: application/json` (si no, `415`), se rechazan peticiones con `Origin` o `Sec-Fetch-Site` de otro origen (`403`) para mitigar CSRF, los errores internos no filtran detalles y los assets con hash de `dist/assets/` se sirven con caché inmutable.

## Estructura del proyecto

```text
.opencode/agents/        Subagentes personalizados (frontend, backend, testing)
data/tasks.json          Persistencia JSON local de tareas (semilla incluida)
public/                  Foto de perfil y favicon
server/                  API REST + servidor estático (Node nativo)
src/
  data/cv.ts             Fuente de verdad del contenido del CV
  data/interview.ts      Preguntas y respuestas de entrevista (STAR)
  lib/tasksApi.ts        Cliente HTTP tipado para /api/tasks
  hooks/useTasks.ts      Estado y operaciones de tareas
  components/            Secciones del CV, panel de tareas y UI reutilizable
tests/                   Pruebas de integración y revisión de código
vite.config.ts           React + Tailwind + middleware /api + configuración Vitest
```

## API de tareas

Recurso: `/api/tasks`. Todas las respuestas son JSON (`charset=utf-8`, `Cache-Control: no-store`).

```ts
type Task = {
  id: string;
  title: string;                 // 1..120 caracteres
  notes: string;                 // 0..500 caracteres, por defecto ""
  priority: "alta" | "media" | "baja"; // por defecto "media"
  completed: boolean;            // por defecto false
  createdAt: string;             // ISO 8601
  updatedAt: string;             // ISO 8601
};
```

| Método | Ruta | Respuesta |
| --- | --- | --- |
| `GET` | `/api/tasks` | `200 { tasks: Task[] }` |
| `GET` | `/api/tasks/:id` | `200 { task: Task }` · `404` |
| `POST` | `/api/tasks` `{ title, notes?, priority? }` | `201 { task: Task }` · `400 { error, details }` |
| `PATCH` | `/api/tasks/:id` `{ title?, notes?, priority?, completed? }` | `200 { task: Task }` · `400` · `404` |
| `DELETE` | `/api/tasks/:id` | `200 { task: Task }` · `404` |

Otros códigos: `405` método no permitido (con cabecera `Allow`), `413` cuerpo mayor de 100 KB, `415` `Content-Type` no JSON en `POST`/`PATCH`, `403` origen no permitido, `400` JSON inválido, `500` error interno sin filtrar detalles.

## Contenido y decisiones editoriales

- Todo el contenido proviene del PDF `CV JEIMSON 2026 P.pdf` y fue reescrito para relevancia ATS, claridad y foco en resultados. **No se inventaron métricas, clientes ni tecnologías.**
- Se conservaron los avances reales tal como aparecen en el PDF (por ejemplo, «ambos módulos alcanzaron un 50 % de avance» en la Intranet de Compras y RRHH).
- Se omitieron deliberadamente datos personales no relevantes para el puesto y sensibles frente a filtros automáticos (fecha de nacimiento, estado civil, número de hijos y dirección exacta), conservando ciudad, estado y país.
- Las referencias se muestran con los datos de contacto incluidas en el CV original; si el sitio se publica en internet, se recomienda sustituirlas por «disponibles a solicitud» o contar con autorización expresa de las personas referidas.
- «React» aparece en el CV original dentro de las tecnologías de frontend; las respuestas de entrevista no exageran años de experiencia con el framework y se apoyan en evidencia verificable (el panel de tareas de este mismo sitio).

## Subagentes de OpenCode

En `.opencode/agents/` se definieron tres subagentes (`mode: subagent`) con permisos acotados por rutas:

| Agente | Archivos que posee | Rol |
| --- | --- | --- |
| `frontend.md` | `src/**`, `public/**` | React 19, TypeScript, Tailwind v4, diseño dark-mode responsive y accesible. |
| `backend.md` | `server/**`, `data/**` | API REST en Node nativo, persistencia JSON atómica y servidor estático. |
| `testing.md` | `tests/**` | QA: pruebas de integración API + UI, revisión de código e informe de hallazgos. |

El frontend y el backend se delegaron en paralelo; `testing` revisó la integración cuando ambas implementaciones terminaron.

## Nota sobre MCPs

En el entorno de ejecución no había servidores MCP de React ni de frontend design conectados, por lo que el diseño y las buenas prácticas se aplicaron directamente desde las instrucciones de los subagentes y la verificación visual con el navegador integrado.
