# Informe de revisión e integración — CV web + panel de tareas

- **Fecha:** 2026-12-17
- **Alcance revisado:** `src/**`, `server/**`, `vite.config.ts`, `index.html`, `data/tasks.json`, `README.md`
- **Pruebas creadas:** `tests/api.integration.test.ts`, `tests/tasks-panel.test.tsx`, `tests/app-render.test.tsx`
- **Cambios en producción:** ninguno (solo se escribió en `tests/**`)
- **Dependencias instaladas:** ninguna

## Veredicto

**APTO CON OBSERVACIONES**

No se encontraron defectos funcionales ni incumplimientos del contrato API en las
pruebas de integración (49/49 en verde). `npm run typecheck` y `npm run build`
terminan correctamente. Los hallazgos restantes son de seguridad en despliegue,
accesibilidad/UX en un breakpoint concreto y mantenibilidad; ninguno bloquea la
entrega.

---

## 1. Resultado de la ejecución de pruebas

Comando: `npx vitest run`

| Archivo | Nº tests | Resultado | Duración aprox. |
| --- | ---: | --- | ---: |
| `tests/api.integration.test.ts` | 32 | 32 pass / 0 fail | ~1.24 s |
| `tests/tasks-panel.test.tsx` | 14 | 14 pass / 0 fail | ~4.26 s |
| `tests/app-render.test.tsx` | 3 | 3 pass / 0 fail | ~2.53 s |
| **Total** | **49** | **49 pass / 0 fail** | **6.56 s (suite completa)** |

Cobertura funcional verificada:

- **API (`server/app.mjs` + `server/storage.mjs`):** GET inicial y creación del
  archivo, POST 201 con forma exacta del `Task` y defaults, límites 120/500,
  validaciones 400 (campos y JSON inválido), 413 (>100 KB declarado y real),
  GET/PATCH/DELETE por id, PATCH parcial y `updatedAt` monotónico, 404, 405 con
  `Allow`, OPTIONS 204, 404 JSON en rutas desconocidas, persistencia en disco
  tras cada operación y tras reinicio del servidor, formato legado (array), JSON
  corrupto/estructura inválida → 500 sin sobrescribir, concurrencia de 15 POST
  simultáneos sin pérdidas ni temporales huérfanos, cabeceras
  `Content-Type: application/json; charset=utf-8` y `Cache-Control: no-store`.
- **Estáticos y seguridad:** `index.html`, assets con MIME y `Content-Length`,
  fallback SPA, HEAD, 405 para métodos no GET/HEAD, bloqueo de path traversal
  (`/../`, `%2e%2e`, `..%2f`) con 403, NUL y codificación inválida con 400, y
  404 con pista de build si no existe `index.html`.
- **Panel (`#/panel`, jsdom + Testing Library + user-event):** carga inicial,
  listado ordenado (pendientes primero), creación con título/notas/prioridad,
  validación de título vacío y solo espacios, error de red en creación y en
  carga con reintento, toggle completar/reabrir, edición en línea y cancelación,
  validación en edición, eliminación con confirmación en dos pasos y
  cancelación, filtros Todas/Pendientes/Completadas, estados vacíos (inicial y
  de filtro), reversión optimista con error de acción, y escape de HTML (XSS).
- **CV (`#/`):** identidad, rol, titular, secciones y anclas, experiencia,
  proyectos, pitch de 30 segundos, 14 preguntas de entrevista con despliegue y
  filtro por categoría, preguntas para el entrevistador, referencias y
  navegación por `hashchange` CV ↔ panel con cambio de `document.title`.

Temporal y mocks: cada test de API usa un `dataFile`/`publicDir` único bajo
`os.tmpdir()` y los elimina en `afterEach`; los servidores se cierran con
`closeAllConnections()`. Los tests de UI restauran `fetch`, hash y título. No se
modificó `data/tasks.json`.

---

## 2. Hallazgos priorizados

### Crítico

Ninguno.

### Alto

Ninguno.

### Medio

#### M1 — API de tareas sin autenticación ni validación de `Content-Type`/`Origin`, con escucha por defecto en `0.0.0.0`

- **Archivos/líneas:**
  - `server/index.mjs:13` (`DEFAULT_HOST = "0.0.0.0"`), `server/index.mjs:30-32`
  - `server/app.mjs:675-712` (`createApiHandler`: no hay auth ni comprobación de `Origin`)
  - `server/app.mjs:583-592` y `server/app.mjs:350-361` (se parsea JSON sea cual sea el `Content-Type`)
- **Descripción:** cualquier cliente que alcance el puerto 3001 puede listar,
  crear, editar y borrar tareas de `data/tasks.json`. Además, como el servidor no
  exige `Content-Type: application/json`, un sitio de terceros podría enviar un
  `POST` "simple" (`text/plain`) con cuerpo JSON desde el navegador de la víctima
  hacia `http://localhost:3001/api/tasks` y crear tareas (CSRF de escritura); no
  hay cabeceras CORS, por lo que no podría leer la respuesta, pero sí mutar el
  archivo. `PATCH`/`DELETE` no son métodos "simples", pero quedan expuestos a
  cualquiera con acceso de red si el host es público.
- **Pasos de reproducción (entorno local):**
  1. `npm start` (escucha en `0.0.0.0:3001`).
  2. Desde otro equipo de la red: `curl http://<ip>:3001/api/tasks` → 200 con las tareas.
  3. `curl -X POST http://<ip>:3001/api/tasks -H "Content-Type: text/plain" -d '{"title":"x"}'` → 201.
- **Recomendación:** si el panel es solo local, cambiar el host por defecto a
  `127.0.0.1`; si se publica, añadir autenticación (token/sesión) o deshabilitar
  las mutaciones en producción. Exigir `Content-Type: application/json` en
  `POST`/`PATCH`, validar `Origin`/`Sec-Fetch-Site` cuando aplique y documentar
  en el README la exposición de la API. No afecta a la corrección funcional ni a
  las pruebas actuales (el frontend ya envía `application/json`).

### Bajo

#### B1 — En anchos 1024–1279 px el header no ofrece enlace al panel

- **Archivos/líneas:** `src/components/layout/Navbar.tsx:109-115` (enlace
  `Panel` con `xl:inline-flex`), `:86` (nav de escritorio `lg:flex`), `:132`
  (botón de menú móvil `lg:hidden`).
- **Descripción:** en el rango `lg` (1024–1279 px) la navegación de escritorio
  está visible y el botón de menú móvil oculto, pero el enlace «Panel» permanece
  oculto hasta `xl`. El panel solo queda accesible desde el enlace del footer
  (`src/components/layout/Footer.tsx:41-47`) o escribiendo `#/panel`.
- **Recomendación:** cambiar `xl:inline-flex` por `lg:inline-flex` en el enlace
  «Panel» (y revisar el ancho de la fila de navegación con los 8 ítems) o
  incluirlo en la lista de navegación de escritorio.

#### B2 — Diferencia de comportamiento dev vs. producción para rutas que empiezan por `/api`

- **Archivos/líneas:** `vite.config.ts:20` (`req.url.startsWith("/api")`) frente a
  `server/app.mjs:858-859` (`pathname === "/api" || pathname.startsWith("/api/")`).
- **Descripción:** en desarrollo, `/apix`, `/api-docs` o `/apiary` entran al
  handler de API y reciben un 404 JSON; en producción caen al fallback SPA y
  devuelven `index.html` con 200. Además `handlerPromise` queda cacheado como
  promesa rechazada si el import inicial falla (`vite.config.ts:22-24`).
- **Recomendación:** usar la misma condición `pathname === "/api" || pathname.startsWith("/api/")`
  en el middleware y permitir reintentar el import reseteando `handlerPromise` en
  caso de error.

#### B3 — Inconsistencia de orden tras completar una tarea en el filtro «Todas»

- **Archivos/líneas:** `src/hooks/useTasks.ts:149-179` (toggle; comentario
  `:157` «Sin reordenar»), `src/hooks/useTasks.ts:16-24` (`sortTasks`),
  `server/storage.mjs:152-167` (`sortTasks` del backend).
- **Descripción:** el backend y la carga inicial ordenan pendientes primero y
  luego por `createdAt` descendente, pero al marcar como completada una tarea en
  «Todas» la tarjeta se queda en su posición original hasta recargar o cambiar de
  filtro. Es intencional para no perder foco, pero el usuario ve un orden
  distinto al que obtendría tras un `GET`.
- **Recomendación:** mantener el no-reordenar por accesibilidad/foco si se
  prefiere, pero documentarlo en la UI/README, o reordenar suavemente al
  finalizar la petición (no durante) respetando el foco.

#### B4 — Valores derivados de `src/data/**` duplicados como literales en componentes

- **Archivos/líneas:** `src/components/cv/Hero.tsx:111` («20 años de
  experiencia»), `src/components/cv/EducationSection.tsx:93` («180 h · 2024»).
  Fuentes: `src/data/cv.ts:144-149` (`metrics`) y `src/data/cv.ts:483-505`
  (`training`).
- **Descripción:** no son datos inventados (coinciden con `src/data`), pero al
  estar hardcodeados pueden desincronizarse si se edita la fuente de verdad.
- **Recomendación:** derivar la insignia de `metrics`/`profile` y el resumen de
  `training` (p. ej. suma de `hours` y años únicos).

#### B5 — Assets con hash sin cabecera de caché

- **Archivos/líneas:** `server/app.mjs:840-842`.
- **Descripción:** solo los HTML reciben `Cache-Control: no-cache`; JS/CSS/fuentes
  de `dist/assets` (con hash en el nombre) se sirven sin `Cache-Control` ni
  `ETag`, lo que reduce el rendimiento en producción.
- **Recomendación:** añadir `Cache-Control: public, max-age=31536000, immutable`
  para `/assets/*` con hash y `ETag`/`Last-Modified` opcional para el resto.

### Nit

#### N1 — Dos regiones `role="status"` simultáneas en el panel

- **Archivos/líneas:** `src/components/panel/TasksPanel.tsx:27` (`LoadingState`)
  y `src/components/panel/TasksPanel.tsx:364-366` (`notice`, siempre montado).
- **Descripción:** durante la carga hay dos regiones vivas `role="status"`
  (una vacía y otra con «Cargando tareas…»); algunos lectores de pantalla pueden
  anunciar duplicado o vacío. En las pruebas obliga a no usar `getByRole("status")`
  ambiguo.
- **Recomendación:** renderizar el `p` de `notice` solo cuando haya texto o
  retirar `role="status"` de uno de los dos.

#### N2 — Botones «Copiar respuesta» con nombre accesible repetido

- **Archivos/líneas:** `src/components/cv/InterviewSection.tsx:450-457`;
  `src/components/ui/CopyButton.tsx:12-13,35` ya soporta `ariaLabel`.
- **Descripción:** si hay varias preguntas desplegadas, todos los botones se
  llaman «Copiar respuesta».
- **Recomendación:** pasar `ariaLabel={`Copiar respuesta: ${question.question}`}`
  (y análogamente en el pitch si se desea).

#### N3 — `aria-controls="mobile-menu"` apunta a un nodo ausente cuando el menú está cerrado

- **Archivos/líneas:** `src/components/layout/Navbar.tsx:130` y render condicional
  en `:154-158`.
- **Descripción:** el atributo de relación existe siempre, pero el `div#mobile-menu`
  solo se monta al abrir. Es una práctica habitual, aunque algunos validadores/AT
  lo marcan.
- **Recomendación:** mantener el contenedor en el DOM oculto (`hidden`) o emitir
  `aria-controls` solo con `open`.

#### N4 — Patrón de `.gitignore` no cubre los temporales atómicos

- **Archivos/líneas:** `.gitignore:6` (`data/tasks.json.tmp`) frente a
  `server/storage.mjs:203` (`.${base}.${unique}.tmp` → `.tasks.json.<pid>...tmp`).
- **Descripción:** si un proceso muere entre la escritura del temporal y el
  `rename`, el archivo `.tasks.json.*.tmp` quedaría sin ignorar.
- **Recomendación:** ignorar `.tasks.json.*.tmp` o `data/.*.tmp`.

#### N5 — Fuentes remotas de Google Fonts en CSS

- **Archivos/líneas:** `src/index.css:1`.
- **Descripción:** hay fallbacks locales bien definidos, pero la importación
  remota añade una dependencia de red/CSP y una petición a terceros en cada carga.
- **Recomendación:** para producción, autohospedar las fuentes o eliminar el
  `@import` si se prioriza privacidad/offline.

#### N6 — `request()` no fusiona `init.headers` personalizados

- **Archivos/líneas:** `src/lib/tasksApi.ts:103-114`.
- **Descripción:** `headers` se construye de cero y se pasa después de `...init`,
  por lo que un `init.headers` futuro se descartaría. Hoy no hay llamadores que
  lo usen.
- **Recomendación:** fusionar `init.headers` con los valores por defecto o
  documentar que no se admite.

---

## 3. Checklist de integración

| Área | Estado | Evidencia |
| --- | --- | --- |
| Contrato API respetado por backend | ✅ | `tests/api.integration.test.ts`: forma del `Task`, defaults, códigos 200/201/204/400/404/405/413/500, `{ tasks }` / `{ task }`, `Allow`, `Cache-Control: no-store`, `Content-Type` JSON. |
| Contrato API respetado por frontend | ✅ | `src/lib/tasksApi.ts` consume `/api/tasks`, `encodeURIComponent(id)`, lee `payload.task ?? payload`, acepta 204 en DELETE, mapea `error`/`details`; probado con backend fake fiel en `tests/tasks-panel.test.tsx`. |
| Persistencia JSON y reinicio | ✅ | Escritura atómica + cola por archivo; verificado en disco tras POST/PATCH/DELETE, tras reinicio, formato legado, archivo corrupto intacto y 15 POST concurrentes sin pérdida. |
| Estados de carga | ✅ | `LoadingState` en `TasksPanel.tsx:25-42` y estado `loading` en `useTasks.ts`; botón «Actualizar» deshabilitado mientras carga. |
| Estados de error y reintento | ✅ | `ErrorState` con «Reintentar» (`TasksPanel.tsx:44-63`), banner de error con tareas existentes (`:306-329`), error de acción con cierre (`:288-304`), errores de campo/servidor en `TaskForm` y `EditTaskForm`; probado con fallos de red. |
| Actualización optimista y reversión | ✅ | `useTasks.ts:122-204`: snapshot + reversión en toggle/edición/eliminación; probado el toggle fallido. |
| XSS | ✅ | Sin `dangerouslySetInnerHTML`/`innerHTML` en `src/**`; React escapa título/notas; prueba explícita con `<img onerror>` y `<script>`. |
| Path traversal / estáticos | ✅ | `server/app.mjs:808-848` decodifica, rechaza NUL/codificación inválida y valida `candidate` dentro de `staticRoot`; probado con 5 variantes y 403. |
| Seguridad básica de despliegue | ⚠️ | Ver **M1**: API sin auth, sin validación de `Content-Type`/`Origin` y `HOST=0.0.0.0` por defecto. |
| Accesibilidad básica | ✅ (con nits) | Skip link (`CvPage.tsx:16-21`), `main` con `tabIndex=-1`, secciones con `aria-labelledby`, formularios con `label`/`aria-invalid`/`aria-describedby`/`role=alert`, confirmación con foco gestionado (`TaskItem.tsx:66-68,174`), `aria-pressed` en filtros, `aria-expanded`/`aria-controls`/`inert` en preguntas, `:focus-visible` y `prefers-reduced-motion`, estilos de impresión. Nits N1–N3. |
| Responsive por clases | ✅ (con B1) | Uso consistente de `sm:`, `md:`, `lg:`, `xl:` y grids fluidos; única salvedad el enlace «Panel» en 1024–1279 px (**B1**). |
| Fuente de verdad de datos | ✅ | Contenido del CV y entrevista proviene de `src/data/cv.ts` y `src/data/interview.ts`; sin métricas inventadas detectadas; literales duplicados menores en **B4**. |
| No uso de `localStorage` para tareas | ✅ | Solo se menciona en textos/comentarios; la persistencia pasa por `fetch` a `/api/tasks`. |
| Compilación TypeScript y build | ✅ | `npm run typecheck` y `npm run build` correctos (ver sección 4). |

---

## 4. Resultados de `npm run typecheck` y `npm run build`

```text
> cv-jeimson-lanz@1.0.0 typecheck
> tsc --noEmit
(sin errores, exit code 0)
```

```text
> cv-jeimson-lanz@1.0.0 build
> tsc --noEmit && vite build

vite v8.4.4 building client environment for production...
✓ 2264 modules transformed.
dist/index.html                   1.84 kB │ gzip:   0.70 kB
dist/assets/index-BWP29JDO.css   65.96 kB │ gzip:  11.52 kB
dist/assets/index-Bvw8ay5R.js   361.21 kB │ gzip: 108.14 kB
✓ built in 693ms
```

---

## 5. Archivos creados en `tests/`

- `tests/api.integration.test.ts` — 32 pruebas de integración HTTP/estáticos/persistencia.
- `tests/tasks-panel.test.tsx` — 14 pruebas de interacción del panel (`App` en `#/panel`).
- `tests/app-render.test.tsx` — 3 pruebas de render del CV y navegación por hash.
- `tests/review-report.md` — este informe.
