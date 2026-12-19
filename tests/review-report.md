# Informe de revisión e integración — CV web + Auth.js + panel privado

- **Fecha:** 2026-12-18
- **Alcance revisado:** `src/**`, `server/**`, `vite.config.ts`, `index.html`, `README.md`, `package.json`, `.gitignore`
- **Pruebas en `tests/`:** `api.integration.test.ts`, `tasks-panel.test.tsx`, `auth-ui.test.tsx`, `app-render.test.tsx`
- **Cambios en producción:** ninguno (solo se escribió en `tests/**`)
- **Dependencias instaladas:** ninguna

## Veredicto

**APTO CON OBSERVACIONES**

La integración de Auth.js (`@auth/core`) con el servidor Node nativo y el panel
privado (`#/panel`) funciona de extremo a extremo. Las 69 pruebas pasan
(API real con servidor efímero, UI del panel con `fetch` mockeado, flujo de
login/logout y render del CV). `npm run typecheck` y `npm run build` terminan sin
errores.

Los defectos funcionales y de contrato detectados en la ronda anterior quedaron
resueltos. Los hallazgos restantes son de documentación, endurecimiento de
seguridad para un despliegue expuesto y matices de accesibilidad; ninguno
bloquea la entrega local.

---

## 1. Resultado de la ejecución de pruebas

Comando: `npx vitest run`

| Archivo | Nº tests | Resultado | Duración aprox. |
| --- | ---: | --- | ---: |
| `tests/api.integration.test.ts` | 42 | 42 pass / 0 fail | ~6,0 s |
| `tests/tasks-panel.test.tsx` | 18 | 18 pass / 0 fail | ~15,0 s |
| `tests/auth-ui.test.tsx` | 6 | 6 pass / 0 fail | ~4,7 s |
| `tests/app-render.test.tsx` | 3 | 3 pass / 0 fail | ~2,0 s |
| **Total** | **69** | **69 pass / 0 fail** | **19,5 s (suite completa)** |

> Las duraciones por archivo son la suma de sus tests en la ejecución en
> paralelo; la suite completa termina en ~19,5 s. El stderr de Auth.js en los
> casos de cookie manipulada quedó silenciado en las pruebas para no ensuciar la
> salida.
>
> **Credencial local para las pruebas de login:** las pruebas de integración que
> requieren una sesión real (login correcto, logout, cookie manipulada, CRUD con
> sesión, 415/403, persistencia, rutas de API y parte de estáticos/traversal)
> obtienen la contraseña de `process.env.TEST_PASSWORD` o, si no está definida,
> de `data/.test-password` (archivo local ignorado por Git). Si ninguno existe,
> esas pruebas se marcan como omitidas con `it.skipIf`/`describe.skipIf` en lugar
> de fallar; para ejecutar la suite completa de autenticación hay que definir
> `TEST_PASSWORD` o crear `data/.test-password`. La contraseña no se versiona ni
> se imprime en los tests.

Cobertura funcional verificada:

- **Auth.js real (`server/auth.mjs` + `server/app.mjs`):**
  - `GET /api/auth/session` sin cookie → `200 null` JSON, `Cache-Control: no-store`.
  - `GET /api/auth/csrf` → token y cookies `HttpOnly`, `SameSite=Lax`, `Path=/`
    (sin `Secure` en HTTP local).
  - `POST /api/auth/callback/credentials` (form-urlencoded) con CSRF válido →
    `302` + cookie `authjs.session-token` `HttpOnly`/`SameSite=Lax`; sesión con
    `user.name = "Jeimson"`, `role = "owner"` y `expires` futuro, sin filtrar
    credenciales en la respuesta.
  - Contraseña incorrecta → sin cookie de sesión y sesión `null`.
  - CSRF ausente, falso o sin cookie previa → no inicia sesión (`MissingCSRF`).
  - Logout (`POST /api/auth/signout`) → `302`, cookie de sesión expirada
    (`Max-Age=0`), `GET /api/auth/session` → `null` y `/api/tasks` → `401`.
  - Cookie de sesión manipulada → `401`.
- **Control de acceso a `/api/tasks*`:**
  - Sin sesión: `401 { error: "No autorizado" }` en GET colección, GET ítem,
    POST, PATCH y DELETE; `OPTIONS` → `204` con `Allow` y sin sesión; no se crea
    `tasks.json`.
  - Con sesión: `415` si `POST`/`PATCH` no son JSON; `403` por `Origin` o
    `Sec-Fetch-Site` de otro origen y `200` con mismo origen.
  - Rutas desconocidas `404` JSON, métodos no permitidos `405` con `Allow`,
    `404` en ítem inexistente, `GET /api/tasks/:id`, validaciones `400` (campos,
    tipos, longitudes 120/500, prioridades, cuerpo vacío/array/null/JSON roto),
    `413` (>100 KB declarado y real), `201` con forma exacta del `Task` y
    defaults, PATCH parcial y `updatedAt` creciente, DELETE, persistencia en
    disco y tras reinicio del servidor, formato legado, archivo corrupto/estructura
    inválida → `500` sin sobrescribir, 15 POST concurrentes sin pérdidas ni
    temporales huérfanos.
- **Estáticos y seguridad:** `index.html`/assets con MIME, `Content-Length` y
  `Cache-Control` (inmutable en `assets/`), fallback SPA, HEAD, `405` en
  métodos no GET/HEAD, path traversal bloqueado (`400/403/404` según ruta y
  sesión, sin exponer archivos fuera de `publicDir`), `404` con pista de build
  si falta `index.html`.
- **Flujo de autenticación de UI (`tests/auth-ui.test.tsx` + `tasks-panel`):**
  - `#/panel` sin sesión: esqueleto «Comprobando sesión…» → login con
    «Usuario», «Contraseña» (`type="password"`), botón «Iniciar sesión» y
    validación accesible (`role="alert"`, `aria-invalid`) sin llamadas extra.
  - Credenciales incorrectas: error `role="alert"`, permanece en login y permite
    reintentar; con credenciales válidas pasa al panel.
  - Panel autenticado: usuario «Jeimson», «Cerrar sesión», «Aún no tienes tareas»
    y secciones 01 «Gestión de postulaciones», 02 «Coincidencia ATS»,
    03 «Preparación de entrevistas» en orden.
  - Logout vuelve al login y elimina el panel; el status del `POST
    /api/auth/signout` se ignora y la única fuente de verdad es `getSession()`
    (`src/lib/authApi.ts:225-251`): si el POST falla pero la sesión ya es
    `null`, el logout se considera exitoso; si la sesión sigue activa o
    `getSession()` falla por red, se muestra el aviso accesible de cierre de
    sesión (`SIGNOUT_ERROR`) y se conserva el panel.
  - `401` en `/api/tasks` (sesión caducada) muestra aviso y regresa al login.
  - Secciones privadas operativas: matriz ATS y palabras clave desde
    `src/data/cv.ts`; banco de entrevistas, despliegue de respuesta y filtro por
    categoría desde `src/data/interview.ts`.
- **Panel de tareas (CRUD):** carga con gate, orden pendientes primero, creación
  con título/notas/prioridad, validaciones de título vacío y solo espacios, edición
  en línea y cancelación, validación en edición, toggle completar/reabrir,
  eliminación con confirmación en dos pasos y cancelación, filtros
  Todas/Pendientes/Completadas, estados vacíos, error de red con reintento,
  reversión optimista ante fallo de PATCH y escape de HTML (XSS) en título/notas.
- **CV (`#/`):** identidad, rol, titular, secciones principales y anclas,
  experiencia, proyectos, referencias y navegación. El CV ya **no** renderiza
  ATS ni preparación de entrevistas; `navItems` no incluye «Entrevista» y el
  panel es accesible desde la navegación. Navegación por `hashchange` CV ↔ panel
  con actualización de `document.title`; en `#/panel` sin sesión no se llama a
  `/api/tasks`.

Aislamiento y limpieza: cada test de API usa `dataFile` y `publicDir` únicos bajo
`os.tmpdir()` (creados con `mkdtemp`), cierra servidores con
`closeAllConnections()` y borra los temporales en `afterEach`. Los tests de UI
hacen `cleanup()`, restauran `fetch`, hash, título y tema; los mocks de `fetch`
no dejan estado compartido entre tests. `AUTH_SECRET` se define solo dentro del
test para no crear `data/.auth-secret`; no se modificó `data/tasks.json`.

---

## 2. Hallazgos priorizados

### Crítico

Ninguno.

### Alto

Ninguno.

### Medio

#### M1 — README desactualizado y contradictorio con la seguridad actual

- **Archivos/líneas:** `README.md:5-7`, `README.md:16`, `README.md:41`,
  `README.md:44`, `README.md:48`, `README.md:50`, `README.md:71-93`;
  `package.json:19` (`@auth/core`).
- **Descripción:** el README afirma que el panel «no tiene autenticación de
  usuarios» (`:48`) cuando Auth.js credentials ya protege la API y el panel; la
  tabla del stack dice «sin dependencias externas» (`:16`) pese a
  `@auth/core`; la sección de pruebas habla de 49 tests; no documenta
  `AUTH_SECRET`/`AUTH_SECRET_FILE`, los endpoints `/api/auth/*`, el `401` de
  `/api/tasks*` ni que ATS/entrevistas viven ahora en `#/panel`. Tampoco indica
  cómo acceder al panel (usuario/credenciales) ni que el CV ya no muestra esas
  secciones.
- **Reproducción:** leer `README.md` y contrastar con `server/auth.mjs`,
  `server/app.mjs:740-800` y `src/App.tsx:23-56`.
- **Recomendación:** actualizar README (features, stack con `@auth/core`, número
  de pruebas, variables de entorno, tabla de API con `401`, endpoints de
  autenticación, cookies/CSRF, secciones privadas del panel y guía de acceso).
  Documentar explícitamente que `HOST=0.0.0.0` expone el login y la API.

### Bajo

#### B1 — Sesión JWT sin revocación en servidor; logout solo limpia la cookie

- **Archivos/líneas:** `server/auth.mjs:44` (`SESSION_MAX_AGE_SECONDS = 8 h`),
  `server/auth.mjs:189-192` (`strategy: "jwt"`), `server/auth.mjs:225-243`
  (`session`), `server/auth.mjs:475-527` (handler Auth.js).
- **Descripción:** al ser sesiones JWT sin estado, `signout` elimina la cookie
  del navegador, pero una copia del token robada o reutilizada sigue siendo
  válida hasta su expiración (hasta 8 h). Las pruebas verifican que el tarro de
  cookies queda sin sesión y que la API responde `401` con ese jar, no la
  revocación del token copiado.
- **Recomendación:** para un panel local es aceptable; si se expone en red,
  reducir `maxAge`, rotar `AUTH_SECRET` ante incidentes o usar sesiones con
  almacén/denylist. Documentar el alcance en el README.

#### B2 — Login sin rate limiting y `scryptSync` bloquea el event loop

- **Archivos/líneas:** `server/auth.mjs:87-97` (`verifyOwnerCredentials` con
  `scryptSync`), `server/auth.mjs:194-208` (provider Credentials).
- **Descripción:** cada intento de login ejecuta scrypt síncrono en el hilo
  principal y no hay límite de intentos/lockout. Con el host por defecto
  (`127.0.0.1`, `server/index.mjs:14`) el riesgo es bajo, pero con
  `HOST=0.0.0.0` permite fuerza bruta y bloqueo del servidor mediante peticiones
  concurrentes al callback de credenciales.
- **Recomendación:** si se va a exponer, usar `crypto.scrypt` asíncrono y añadir
  rate limiting/backoff por IP o global, y documentar el requisito de proxy/VPN.

#### B3 — Detrás de un proxy HTTPS la cookie podría no llevar `Secure`

- **Archivos/líneas:** `server/auth.mjs:267-272` (`buildRequestUrl` fija
  `http://${host}`), `server/auth.mjs:186-188` (`trustHost: true`),
  `tests/api.integration.test.ts` (aserciones `not.toMatch(/Secure/i)` para HTTP
  local).
- **Descripción:** la URL que se entrega a Auth.js siempre usa esquema `http`.
  En despliegue directo HTTP local es correcto, pero detrás de un proxy TLS que
  no reescriba el esquema, Auth.js decide las cookies sin `Secure` y los
  `callbackUrl` pueden generarse como `http://`. El README no advierte de ello.
- **Recomendación:** confiar en `X-Forwarded-Proto` solo desde un proxy conocido
  (o documentar terminación TLS en el mismo proceso / variables de despliegue) y
  verificar con una prueba adicional si se publica.

#### B4 — Log de errores ruidoso ante cookies inválidas

- **Archivos/líneas:** `server/auth.mjs:570-575` (`console.error` en
  `getAuthSession`), `server/app.mjs:783-789` (consulta de sesión en cada
  petición a tareas).
- **Descripción:** cualquier petición a `/api/tasks*` con una cookie de sesión
  corrupta/manipulada provoca el log de Auth.js (`JWTSessionError`) y, si falla
  la verificación interna, también el log de `getAuthSession`. Un cliente puede
  generar ruido/volumen de logs pidiendo `/api/tasks` repetidamente. No se filtra
  nada al cliente (siempre `401`).
- **Recomendación:** aceptar el log de Auth.js o bajarlo a `warn`/`debug` en
  producción, y evitar registrar cada cookie inválida (o muestrear). Es un nit
  operativo, no funcional.

### Nit

#### N1 — Dos regiones `role="status"` simultáneas en el panel

- **Archivos/líneas:** `src/components/panel/TasksPanel.tsx:35-52`
  (`LoadingState`, `role="status"`) y
  `src/components/panel/TasksPanel.tsx:438-440` (`p` de `notice`, siempre
  montado con `role="status"`).
- **Descripción:** durante la carga hay dos regiones vivas de estado (una con
  «Cargando tareas…» y otra vacía); los lectores de pantalla pueden anunciar
  duplicado. Proviene de la ronda anterior y sigue presente.
- **Recomendación:** montar el `p` de `notice` solo cuando `notice.length > 0`
  o quitar `role="status"` de uno de los dos.

#### N2 — Fuentes remotas de Google Fonts

- **Archivos/líneas:** `src/index.css:1`.
- **Descripción:** importa Inter/JetBrains Mono/Space Grotesk desde
  `fonts.googleapis.com`; hay fallbacks locales, pero añade una petición a
  terceros y dependencia de red/CSP en producción.
- **Recomendación:** autohospedar las fuentes o eliminar el `@import` si se
  prioriza privacidad/offline.

### Hallazgos previos verificados como resueltos

- Autenticación y autorización de `/api/tasks*` con Auth.js (`server/app.mjs:750-789`),
  cookie `HttpOnly`/`SameSite=Lax`, CSRF en login/logout y logout con limpieza
  de cookie.
- Host por defecto `127.0.0.1` (`server/index.mjs:14`).
- `Content-Type: application/json` obligatorio en `POST`/`PATCH`
  (`server/app.mjs:591-597,637-641,686-690`) y validación de `Origin` /
  `Sec-Fetch-Site` (`server/app.mjs:607-623,756-760`).
- Caché inmutable para `assets/` (`server/app.mjs:929-934`).
- Middleware de Vite alineado con producción, reseteo de `handlersPromise` al
  fallar y cobertura de `/api/auth/*` (`vite.config.ts:28-51`).
- Reordenación tras confirmar el PATCH del toggle (`src/hooks/useTasks.ts:190-192`).
- Enlace «Panel» visible desde `lg` (`src/components/layout/Navbar.tsx:126-132`).
- `aria-label` único en botones «Copiar respuesta»
  (`src/components/cv/InterviewSection.tsx:451-453`).
- `aria-controls` condicional en el menú móvil
  (`src/components/layout/Navbar.tsx:147`).
- `.gitignore` cubre temporales atómicos y `data/.auth-secret`
  (`.gitignore:6-9`).
- `request()` de `tasksApi` fusiona `init.headers` (`src/lib/tasksApi.ts:103-117`).
- Datos de ATS/entrevistas fuera del CV y dentro del panel privado
  (`src/components/cv/CvPage.tsx:24-32`, `src/components/panel/TasksPanel.tsx:266-450`).

---

## 3. Checklist de integración

| Área | Estado | Evidencia |
| --- | --- | --- |
| Contrato API `/api/tasks` (auth) | ✅ | `tests/api.integration.test.ts`: `401 { error: "No autorizado" }` sin sesión en todos los métodos; `OPTIONS` 204; sesión real vía CSRF + callback + cookie. |
| Contrato API `/api/tasks` (CRUD/validación) | ✅ | Forma exacta del `Task`, defaults, límites 120/500, `400`/`404`/`405`/`413`/`415`/`403`, `Allow`, `Cache-Control: no-store`, `Content-Type` JSON en tareas. |
| Auth.js (`/api/auth/*`) | ✅ | `session` null/autenticada (`Jeimson`, `owner`), `csrf`, callback form-urlencoded `302`, cookies `HttpOnly`/`SameSite=Lax`, CSRF obligatorio, logout invalida cookie y API; contraseña incorrecta no crea sesión. |
| Persistencia JSON | ✅ | Escritura atómica/serializada; verificado en disco tras POST/PATCH/DELETE, reinicio con mismo archivo, formato legado, JSON corrupto intacto y 15 POST concurrentes. |
| Contrato frontend ↔ backend | ✅ | `src/lib/tasksApi.ts` y `src/lib/authApi.ts` consumen los endpoints, leen `response.text()` con JSON, mapean `error`/`details`, tratan `302` de Auth.js como éxito y verifican sesión; `signOut()` ignora el status del POST y valida con `getSession()` (`src/lib/authApi.ts:225-251`); probado con backend fake fiel en `tasks-panel` y `auth-ui`. |
| Estados de carga | ✅ | `PanelLoading` («Comprobando sesión…»), `LoadingState` («Cargando tareas…»), botones deshabilitados/spinner en login, crear, editar, cerrar sesión y «Actualizar». |
| Estados de error y reintento | ✅ | `role="alert"` en login, carga/errores de tarea, error de cierre de sesión, error de acción y formularios; reintento de carga; aviso accesible de sesión caducada y regreso al login. |
| Actualización optimista y reversión | ✅ | Toggle/edición/eliminación con snapshot y reversión; reordenación tras confirmar el PATCH; probado fallo de PATCH y de eliminación/creación. |
| XSS | ✅ | Sin `dangerouslySetInnerHTML`/`innerHTML` en `src/**`; React escapa título/notas; prueba con `<img onerror>` y `<script>`. |
| Path traversal / estáticos | ✅ | `server/app.mjs:897-940` decodifica, rechaza NUL/codificación inválida y valida `candidate` dentro de `staticRoot`; probado con 5 variantes y API con traversal. |
| Seguridad básica de despliegue | ✅ (observaciones) | Auth.js, cookies `HttpOnly`/`SameSite=Lax`, CSRF, `401`, `403` por origen, `415`, host local por defecto. Pendientes B1–B3 (revocación JWT, rate limiting, `Secure` tras proxy) y M1 (README). |
| Accesibilidad básica | ✅ (nit N1) | Skip links en CV y panel, `main` con `tabIndex=-1`, `aria-labelledby` en secciones, labels y `aria-invalid`/`aria-describedby`, `role="alert"`/`role="status"`, `aria-pressed` en filtros, `aria-expanded`/`aria-controls` en preguntas y menú, confirmación con foco gestionado, Escape, `prefers-reduced-motion`, `:focus-visible`. |
| Responsive por clases | ✅ | Uso consistente de `sm:`, `md:`, `lg:`, `xl:`; enlace «Panel» visible desde `lg`; grids fluidos y menú móvil. |
| Fuente de verdad de datos | ✅ | CV, ATS (`atsMatch`/`keywords`) y entrevistas (`interviewQuestions`, `elevatorPitch`, etc.) provienen de `src/data/cv.ts` y `src/data/interview.ts`; sin métricas inventadas detectadas. |
| No uso de `localStorage` para tareas/sesión | ✅ | Solo se usa `localStorage` para el tema (`src/hooks/useTheme.ts`); tareas y sesión pasan por `fetch` a `/api/*`. |
| Compilación TypeScript y build | ✅ | `npm run typecheck` y `npm run build` correctos (sección 4). |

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
transforming...
✓ 2270 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   2.65 kB │ gzip:   1.02 kB
dist/assets/index-CSM_Ob2s.css   70.99 kB │ gzip:  12.32 kB
dist/assets/index-DW5WeHJK.js   378.37 kB │ gzip: 112.91 kB

✓ built in 714ms
```

---

## 5. Archivos creados / modificados en `tests/`

- `tests/api.integration.test.ts` — 42 pruebas de integración HTTP (Auth.js, control de acceso, CRUD/validación/persistencia, concurrencia, estáticos y path traversal).
- `tests/tasks-panel.test.tsx` — 18 pruebas de interacción del panel (`App` en `#/panel` con backend fake que incluye sesión Auth.js, tareas y logout verificado con `getSession()`).
- `tests/auth-ui.test.tsx` — 6 pruebas del flujo de autenticación del panel (validación, credenciales incorrectas, login → panel → logout, esqueleto de sesión, sesión caducada y secciones ATS/entrevistas).
- `tests/app-render.test.tsx` — 3 pruebas de render del CV sin ATS/entrevistas y navegación por hash CV ↔ panel.
- `tests/review-report.md` — este informe.
