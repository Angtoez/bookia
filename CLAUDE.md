# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Idioma

- Responde en español. Documentos, comentarios, mensajes de commit y todo texto visible para el usuario en español.
- Identificadores, nombres de comandos, flags y valores técnicos en inglés.

## Estado del proyecto

- Existen la constitución y las features `001-book-catalog-stores` y `002-my-account` (spec, plan y tareas). El repositorio git trabaja en la rama `main`; cada cambio va en una rama con su PR.
- Features 003 (QR de recogida) y 004 (notificaciones en la web) hechas el 09/12/2026: ver «QR y notificaciones» más abajo y `specs/003-*` y `specs/004-*`.
- Feature 002, «Mi cuenta», implementada (`/api/account` y `/me/account`): datos y nombre, contraseña, descarga de datos y borrado de la cuenta. Recorrido manual (T046) hecho el 29/11/2026: resultados en `specs/002-my-account/checklists/validation.md`.
- Backend implementado: base (config, conexión, errores, validación), sesión y roles, auditoría, catálogo (US1) y CRUD de libros, tiendas e inventario (US2, US3), registro y bloqueo de cuentas (US4), reservas (US5), favoritos (US6) y usuarios y auditoría (US7). Frontend: base de la SPA, login, catálogo (US1), registro (US4), administración de libros, tiendas e inventario (US2, US3), reservas (US5), favoritos (US6) y usuarios y auditoría (US7). Las 135 tareas de `tasks.md` están hechas; el recorrido manual (T135) se hizo el 29/11/2026 contra una base de datos en memoria y sus resultados están en `checklists/validation.md`. Detalle en `README.md`.
- Fuera de `tasks.md`, ya hechos: género Manga y 83 cómics y mangas de demostración, 500 libros más repartidos entre los 21 géneros (694 en total), sinopsis de todos los libros de demostración, y un rediseño del frontend (cabecera con búsqueda y menú lateral, portada de estilo editorial y ficha del libro en tres columnas). Ver «Frontend» más abajo.
- Este directorio (`bookia/`) es la raíz del proyecto Spec Kit: ejecuta aquí los scripts y crea aquí el código. Desde el directorio padre, `Get-RepoRoot` resuelve una ruta equivocada.

## Fuentes de verdad (por orden de prioridad)

1. `.specify/memory/constitution.md`: prevalece sobre cualquier otra guía. Se deriva de `../reglas.md`. Versión 1.0.2.
2. `specs/NNN-nombre/spec.md` de cada feature (se deriva de `../spec-input.md`) y sus contratos en `contracts/`.
3. `plan.md`, `data-model.md` y `research.md` de la feature, con las decisiones técnicas concretas.

Lee estos archivos en lugar de fiarte de resúmenes, incluido este.

## Flujo Spec Kit

- Integración `claude` con scripts PowerShell (`.specify/scripts/powershell/*.ps1`). Las skills están en `.claude/skills/speckit-*`; las plantillas, en `.specify/templates/`.
- Ciclo: `speckit-constitution` → `speckit-specify` → `speckit-plan` → `speckit-tasks` → `speckit-implement`, con revisión tras la spec y tras el plan. Hay skills auxiliares (`speckit-clarify`, `speckit-analyze`, `speckit-checklist`, `speckit-converge`).
- Las features nuevas se numeran de forma secuencial (`specs/NNN-nombre/`).
- `.specify/feature.json` es estado local que gestiona Spec Kit; no lo edites a mano.

## Comandos y arquitectura

Definidos en `specs/001-book-catalog-stores/plan.md`. Hoy existen `dev`, `start`, `build`, `lint`, `format`, `test`, `seed`, `seed:demo`, `db:check` y `licenses`.

- Monorepo con workspaces de npm: `backend/` (Express 5 + Mongoose 8, ESM) y `frontend/` (React 19 + Vite + React Router 7 en modo *data* + Tailwind 4).
- Comandos desde `bookia/`: `npm install`, `npm run seed`, `npm run dev`, `npm run lint`, `npm test`, `npm run licenses`.
- `npm run dev -w backend` usa `node --watch-path=src`: el proyecto está en OneDrive, que toca archivos de `node_modules` al sincronizar, y con `--watch` a secas la API se reiniciaba sola y cortaba peticiones.
- MongoDB tiene que ser un *replica set* (las reservas y la auditoría usan transacciones); las pruebas usan `MongoMemoryReplSet`.
- La API usa campos JSON en `snake_case` y rutas en `camelCase`. El contrato está en `specs/001-book-catalog-stores/contracts/`.
- Sesión: el JWT lleva `{sub, ver}` y `authenticate` rechaza el token si `ver` no coincide con `users.session_version`, que sube al cambiar la contraseña. `session_version` nunca sale en una respuesta ni en la exportación. `setSessionCookie(res, user)` recibe el documento, no el id.
- `audit_logs` es inmutable (hooks del modelo). La única excepción es `AuditLog.anonymizeAccount`, que al borrar una cuenta quita su nombre y su correo. `GET /auditLogs` no usa `populate`: así distingue el sistema (sin `user_id`) de una cuenta borrada (`user_deleted`).
- Frontend:
  - `react-router` se mantiene en la 7.x, como fija el plan, aunque ya exista la 8.
  - `main.jsx` usa el `RouterProvider` de `react-router/dom`: es el que aplica la opción `flushSync` de `navigate`. En las pruebas se pasa `flushSync` de `react-dom` al de `react-router`, porque Vitest carga `react-router/dom` como otra copia del paquete. Si hay que salir de una ruta protegida y vaciar la sesión, primero `await navigate(..., { flushSync: true })` y después vaciar la sesión; si no, `RequireAuth` manda al login (ver `DeleteAccountSection.jsx`).
  - No se usa `eslint-plugin-react` porque no admite ESLint 10. La prohibición del atributo `style` se hace con `no-restricted-syntax` en `eslint.config.js`, y las reglas de hooks vienen de `eslint-plugin-react-hooks`.
  - Las lecturas de la API pasan por `hooks/useApiQuery.js`, que deriva `loading` sin actualizar el estado dentro de `useEffect`, como exigen las reglas de `react-hooks` 7.
  - Los importes se escriben en la moneda de `GET /api/config`, que no tiene por qué ser el euro, y se convierten a céntimos con `utils/money.js`, sin coma flotante. `utils/isbn.js` y `utils/passwordPolicy.js` repiten las reglas del backend: si cambian en un lado, hay que cambiarlas en el otro.
  - La marca está en los tokens `primary-*` y `paper` de `index.css`; los componentes no usan nombres de color de Tailwind para la marca.
  - Modo oscuro (`ThemeToggle.jsx` en la cabecera, `hooks/useTheme.js`): clase `dark` en `<html>`, guardada en `localStorage` (`bookia-theme`) y aplicada antes de pintar por `public/theme-init.js` (archivo aparte porque la CSP no admite scripts en línea). `html.dark` en `index.css` redefine `paper`, `surface`, la escala `stone` y los tokens `accent*`, `danger*`, `success*` y `warning*`. En componentes nuevos: `bg-surface` en lugar de `bg-white`, `text-accent`/`text-accent-strong`/`outline-accent` para la marca sobre superficies y los tokens de estado en lugar de `red-*`, `emerald-*` o `amber-*` claros. Los fondos de marca (`bg-primary-*` con texto blanco) y las portadas (`neutral` y paleta de géneros) no cambian con el modo. Las portadas salen de Open Library por ISBN (`utils/bookCover.js`), con una genérica por género mientras cargan o si no existen.
  - Cabecera (`Layout.jsx`), fija con `sticky`: botón de menú y logotipo a la izquierda, búsqueda (`NavSearch.jsx`) en el centro y menú de usuario (`UserMenu.jsx`) a la derecha. En escritorio la búsqueda es una barra siempre visible y en móvil una lupa; lo decide `useMediaQuery(DESKTOP_QUERY)`, que sin `matchMedia` (jsdom) se comporta como en móvil. `UserMenu` despliega la cuenta, la administración si es admin y "Cerrar sesión". El panel lateral de `NavBar.jsx` (un `<dialog>` modal como `ConfirmDialog`) sigue con todos los enlaces y los géneros. Como la cabecera tapa lo que queda debajo, los anclajes usan `scroll-mt-20`. El pie es `SiteFooter.jsx`.
  - `CatalogPage` sin filtros y en la página 1 es la portada: `HomeHero` (banner, con el `h1` oculto), `HowItWorks` (plazos de `GET /api/config`; ancla `#como-funciona`), `HomeShelves` (secciones con `BookShelf`) y el listado. Sobre el listado, con o sin filtros, están los chips de `GenreChips.jsx`. Las secciones a todo lo ancho usan `mx-[calc(50%-50vw)]`, por eso el contenedor de `Layout` lleva `overflow-x-clip`.
  - Las tablas de administración van en un contenedor `relative overflow-x-auto`: sin `relative`, los `sr-only` de la tabla (que son `absolute`) se salen del contenedor y la página entera se desplaza en horizontal en el móvil, porque `overflow-x-clip` no recorta elementos posicionados respecto a un ancestro exterior.
  - La ficha (`BookDetailPage`) usa `grid-template-areas` para cambiar el orden en móvil, con `BookAvailabilityBox` (disponibilidad y reservas) y `GenreShelf` al pie.
  - El administrador no reserva ni guarda favoritos: el frontend le oculta «Mis reservas», «Mis favoritos» y el corazón (`FavoriteButton` devuelve `null`). La API sí le aceptaría favoritos.
  - `pages/PrivacyPage.jsx` (`/privacidad`) describe los datos que trata Bookia de verdad: si cambian el modelo de usuario, la cookie de sesión o un servicio externo (p. ej. Open Library), hay que actualizarla. Los datos del responsable están en `PRIVACY_OWNER`: Bookia es un proyecto escolar y el responsable es el propio autor, con el correo propio del proyecto (no uno personal). Si un campo vale `null`, la página lo muestra como pendiente.
  - Valoraciones provisionales: Bookia aún no tiene reseñas. `services/reviewsService.js` (`listTopRated`, `getBookRating`) lee `services/topRatedSample.js`, con valoraciones reales de Open Library consultadas el 24/10/2026. Cuando exista el endpoint, solo cambia ese servicio. Como la API no busca por ISBN, `listTopRated` busca cada libro por título: si se renombra uno de esos libros, hay que actualizar su título en `topRatedSample.js`.
- QR y notificaciones (features 003 y 004):
  - Cada reserva tiene `pickup_code` (`BK-XXXX-XXXX`, alfabeto sin 0/1/I/L/O). Lo genera `utils/pickupCode.js` con `crypto.randomInt`, lo protege un índice único parcial, y `ensurePickupCodes()` se lo da al arrancar a las reservas antiguas. `frontend/src/utils/pickupCode.js` repite la normalización: si cambia en un lado, hay que cambiarla en el otro.
  - El QR se dibuja como SVG con `qrcode-generator` (`QrCode.jsx`), siempre negro sobre blanco. `GET /reservations/byCode/:code` es solo para administradores y tiene su propio límite (60/min). La cámara (`QrCameraScanner.jsx`) usa `qr-scanner` cargado con `import()`; su *worker* sale de un `blob:`, por eso la CSP de `app.js` lleva `worker-src 'self' blob:`.
  - Las notificaciones se crean en `applyTransition` (`notificationService.notifyTransition`), dentro de la transacción; las cancelaciones de la propia persona o por borrar la cuenta no se avisan. «Caduca pronto» lo crea el job de caducidad (`notifyExpiringSoon`). Índice único `{reservation_id, type}` y TTL de 90 días.
  - `/api/notifications` es solo para el rol `user`. La campana (`NotificationBell.jsx`) consulta `unreadCount` al navegar y cada 60 s. «Mostrar QR» enlaza a `/me/reservations?qr=<id>`, que abre el QR derivándolo de la URL.
- Datos de demostración (`backend/src/scripts/`): `demoCatalog.js`, `demoComicsManga.js` y `demoCatalogExtra.js` (en archivos aparte para no mover los índices del reparto de inventario; los 500 libros de `demoCatalogExtra.js` están en `demoCatalogExtra1.js` a `5.js` por el límite de 300 líneas) y las sinopsis en `demoSynopses.js`, `demoSynopsesComicsManga.js` y `demoSynopsesExtra1.js` a `4.js`. Si se añaden libros, el ISBN no puede estar ya en ningún catálogo y la sinopsis va con el mismo ISBN. `seed:demo` no sobrescribe nada salvo para rellenar la sinopsis de los libros que no la tienen. Los ISBN son de ediciones reales con portada en Open Library.
