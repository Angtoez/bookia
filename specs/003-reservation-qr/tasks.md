---

description: "Lista de tareas de la feature 003-reservation-qr"
---

# Tasks: QR de recogida de reservas

**Input**: documentos de diseño de `specs/003-reservation-qr/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/rest-api.md](./contracts/rest-api.md), [contracts/ui-routes.md](./contracts/ui-routes.md) y [quickstart.md](./quickstart.md)

**Tests**: son obligatorios (constitución, principio VI). En cada historia, las pruebas se escriben primero.

**Organization**: tareas agrupadas por historia (US1 a US3, como en spec.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos y sin dependencias pendientes).
- **[Story]**: historia de usuario de la tarea.

## Convenciones para todas las tareas

Son las de la [feature 002](../002-my-account/tasks.md#convenciones-para-todas-las-tareas), y además:

- **Código de recogida**: siempre se normaliza con `normalizePickupCode` antes de usarlo. Las reglas de `backend/src/utils/pickupCode.js` y `frontend/src/utils/pickupCode.js` son las mismas: si cambian en un lado, hay que cambiarlas en el otro.
- **QR**: negro sobre blanco en los dos modos, sin atributo `style`.

---

## Phase 1: Setup

- [X] T001 Comprueba que en `main` pasan `npm run lint` y `npm test`.
- [X] T002 Instala `qrcode-generator` en `frontend` y comprueba `npm run licenses`.

---

## Phase 2: Foundational (prerrequisitos de todas las historias)

**Purpose**: el código existe, es único, se rellena en las reservas antiguas y sale en las respuestas.

### Pruebas de la fase 2

- [X] T003 [P] Escribe `backend/tests/unit/utils/pickupCode.test.js`:
  - `generatePickupCode` cumple `PICKUP_CODE_PATTERN` y solo usa el alfabeto;
  - 1000 códigos seguidos no se repiten;
  - `normalizePickupCode` acepta minúsculas, sin guiones, con espacios y con un guion bajo de más; devuelve `null` con otra longitud, con caracteres ambiguos (`0`, `O`, `1`, `I`, `L`) o sin el prefijo `BK`.
- [X] T004 [P] Escribe `backend/tests/integration/reservations.pickupCode.test.js` (bloque «código»):
  - una reserva nueva responde con `pickup_code` válido;
  - dos reservas tienen códigos distintos;
  - `GET /reservations/mine` lo incluye;
  - `GET /account/export` lo incluye en cada reserva;
  - `ensurePickupCodes` asigna código a reservas insertadas sin él y una segunda ejecución no cambia nada;
  - el índice único rechaza un código repetido, y `isPickupCodeConflict` reconoce el error;
  - en `pickupCode.test.js` (unidad), `withPickupCodeRetry` repite tras un choque, se rinde a los 3 intentos y no repite otros errores.

### Implementación de la fase 2

- [X] T005 [P] Crea `backend/src/utils/pickupCode.js`: `PICKUP_CODE_ALPHABET`, `PICKUP_CODE_PATTERN`, `generatePickupCode()` con `crypto.randomInt` y `normalizePickupCode(value)` ([R1](./research.md#r1-formato-y-generación-del-código), [R5](./research.md#r5-búsqueda-por-código)).
- [X] T006 Añade a `backend/src/models/Reservation.js` el campo `pickup_code` (`default: generatePickupCode`, `match: PICKUP_CODE_PATTERN`) y el índice único parcial ([R2](./research.md#r2-unicidad)).
- [X] T007 Crea `backend/src/services/pickupCodeService.js`, con `isPickupCodeConflict(err)` y `ensurePickupCodes()` ([R3](./research.md#r3-códigos-para-las-reservas-existentes)).
- [X] T008 En `backend/src/services/reservationService.js`, `createReservation` repite la transacción hasta 3 veces si `isPickupCodeConflict`, y `toPublic` añade `pickup_code`.
- [X] T009 [P] Añade `pickup_code` a cada reserva de `buildAccountExport` en `backend/src/services/accountService.js`.
- [X] T010 Llama a `ensurePickupCodes()` en `backend/src/server.js` tras conectar y antes de abrir el puerto, con un mensaje si asigna alguno.
- [X] T011 Actualiza `specs/001-book-catalog-stores/contracts/rest-api.md` (`Reservation` con `pickup_code`).

**Checkpoint**: todas las reservas tienen código y la API lo devuelve a su titular.

---

## Phase 3: User Story 1 - Enseñar el QR de mi reserva (Priority: P1) 🎯 MVP

**Goal**: el cliente ve su QR en «Mis reservas».

**Independent Test**: escenario 2 a 4 del [quickstart](./quickstart.md).

### Pruebas de la historia 1

- [X] T012 [P] [US1] Escribe `frontend/tests/utils/pickupCode.test.js`, con los mismos casos que T003 para `normalizePickupCode`.
- [X] T013 [P] [US1] Escribe `frontend/tests/components/QrCode.test.jsx`: dibuja un `svg` con `role="img"`, `aria-label` con el código, fondo blanco y un `path` no vacío; dos códigos distintos dan `path` distintos.
- [X] T014 [P] [US1] Amplía `frontend/tests/pages/MyReservationsPage.test.jsx`:
  - «Mostrar QR» aparece en las reservas `pending` y `ready`, y no en `picked_up`, `cancelled` ni `expired`;
  - al pulsarlo, el diálogo muestra el código, el libro, la librería, el precio y el texto de ayuda;
  - «Cerrar» lo cierra.

### Implementación de la historia 1

- [X] T015 [P] [US1] Crea `frontend/src/utils/pickupCode.js`, con las mismas reglas que T005.
- [X] T016 [P] [US1] Crea `frontend/src/components/QrCode.jsx` ([R7](./research.md#r7-dibujar-el-qr)).
- [X] T017 [US1] Crea `frontend/src/components/PickupQrDialog.jsx`, un `<dialog>` modal como `ConfirmDialog`, con el contenido de [ui-routes](./contracts/ui-routes.md).
- [X] T018 [US1] Añade a `frontend/src/pages/MyReservationsPage.jsx` el botón «Mostrar QR» en las reservas activas y el diálogo.
- [X] T019 [US1] Añade a `frontend/src/pages/PrivacyPage.jsx` el código de recogida entre los datos de la reserva (FR-028).

**Checkpoint**: US1 se puede probar sola: el QR se lee con cualquier lector y da el código.

---

## Phase 4: User Story 2 - Encontrar una reserva por su código (Priority: P1)

**Goal**: la tienda encuentra la reserva escribiendo el código o con una pistola lectora, y la marca.

### Pruebas de la historia 2

- [ ] T020 [P] [US2] Añade a `reservations.pickupCode.test.js` el bloque «búsqueda»:
  - 200 a un admin, con `user`;
  - acepta minúsculas y sin guiones;
  - 401 sin sesión;
  - 403 a un usuario, exista o no el código;
  - 400 con un formato no válido;
  - 404 si no existe;
  - una reserva vencida se devuelve como `expired`;
  - `user: null` si la cuenta se borró;
  - 429 al pasar del límite.
- [ ] T021 [P] [US2] Escribe `frontend/tests/components/ScanReservationDialog.test.jsx`, con el servicio mockeado:
  - Intro busca;
  - normaliza el código antes de llamar;
  - formato no válido sin llamar a la API;
  - «Marcar lista» si está `pending` y «Marcar recogida» si está `ready`;
  - aviso sin acción en las cerradas;
  - 404 con su mensaje;
  - tras la acción, el campo queda vacío y con foco.
- [ ] T022 [P] [US2] Amplía `frontend/tests/pages/AdminReservationsPage.test.jsx`: «Escanear reserva» abre el diálogo y al cerrarlo se recarga la tabla.

### Implementación de la historia 2

- [ ] T023 [US2] Añade `createLookupRateLimit` a `backend/src/middlewares/rateLimit.js`, `pickupCodeParamSchema` a `reservationValidators.js`, `findByPickupCode` a `reservationService.js`, `findByCode` a `reservationsController.js` y la ruta `GET /byCode/:code` a `reservationsRoutes.js` ([R5](./research.md#r5-búsqueda-por-código)). La ruta va antes de las que llevan `/:id`.
- [ ] T024 [P] [US2] Añade `findReservationByCode(code)` a `frontend/src/services/reservationsService.js`.
- [ ] T025 [US2] Crea `frontend/src/components/ScanReservationDialog.jsx` ([R6](./research.md#r6-acciones-desde-el-diálogo)).
- [ ] T026 [US2] Añade el botón «Escanear reserva» a `frontend/src/pages/admin/AdminReservationsPage.jsx`.
- [ ] T027 [US2] Añade la ruta nueva a `specs/001-book-catalog-stores/contracts/rest-api.md`.

---

## Phase 5: User Story 3 - Escanear con la cámara (Priority: P2)

- [ ] T028 [US3] Instala `qr-scanner` en `frontend` y comprueba `npm run licenses`.
- [ ] T029 [P] [US3] Escribe `frontend/tests/components/QrCameraScanner.test.jsx`, con `qr-scanner` mockeado:
  - sin cámara o con el permiso denegado muestra el aviso;
  - un código válido llama a `onCode` una sola vez aunque se lea varias veces;
  - un QR ajeno muestra «Este QR no es de una reserva de Bookia»;
  - al desmontar llama a `destroy`.
- [ ] T030 [US3] Crea `frontend/src/components/QrCameraScanner.jsx`, con `import()` dinámico ([R8](./research.md#r8-leer-el-qr-con-la-cámara-historia-3)), y úsalo en `ScanReservationDialog`.
- [ ] T031 [US3] Comprueba en el navegador la CSP con el *worker*. Si hace falta, añade `worker-src 'self' blob:` en `backend/src/app.js`.
- [ ] T032 [US3] Añade a `PrivacyPage.jsx` que las imágenes de la cámara se procesan en el dispositivo y no se envían ni se guardan.

---

## Phase 6: Polish

- [ ] T033 `npm run lint`, `npm test` con cobertura y `npm run licenses` en verde.
- [ ] T034 Actualiza `README.md` y `CLAUDE.md`.
- [ ] T035 Recorrido manual del [quickstart](./quickstart.md), con los resultados en `checklists/validation.md`.

---

## Implementation Strategy

1. Fases 1 y 2, y US1: el cliente ya tiene su QR (MVP, primer PR).
2. US2: la tienda lo busca por código.
3. US3: la cámara.
4. Fase 6.

## Notes

- Haz un commit al terminar cada fase, con el mensaje en español.
- El recorrido manual va contra una base en memoria, nunca contra Atlas.
