# Implementation Plan: QR de recogida de reservas

**Branch**: `003-reservation-qr` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-reservation-qr/spec.md`

## Summary

Cada reserva recibe un código de recogida aleatorio (`BK-XXXX-XXXX`). El cliente lo enseña como QR desde «Mis reservas» y la tienda lo busca desde la administración, escribiéndolo, con una pistola lectora o con la cámara, para marcar la reserva como lista o recogida.

Enfoque técnico:

- **Datos**:
  - Campo `pickup_code` en `Reservation`, con índice único parcial.
  - Generación con `crypto.randomInt`.
  - Relleno de las reservas antiguas al arrancar (R1 a R3).
- **API**:
  - `pickup_code` en `Reservation` y en la exportación.
  - Ruta nueva solo para administradores, `GET /reservations/byCode/:code`, con su límite de peticiones (R4, R5).
- **Interfaz**:
  - `PickupQrDialog` en «Mis reservas», que dibuja el QR como SVG con `qrcode-generator` (R7).
  - `ScanReservationDialog` en la administración, con campo de texto y cámara con `qr-scanner`, cargado bajo demanda (R6, R8).

El detalle está en [research.md](./research.md).

## Technical Context

**Language/Version**: JavaScript (ES2023, ESM) sobre Node.js 24 LTS; JSX en el frontend. Igual que la 001.

**Primary Dependencies**:
- **Backend**: las de la 001, sin dependencias nuevas.
- **Frontend**: dos dependencias nuevas, ambas MIT:
  - `qrcode-generator` 2.0.4, sin dependencias.
  - `qr-scanner` 1.4.2, solo para la historia 3.

**Storage**: MongoDB (replica set).
- Campo nuevo: `reservations.pickup_code`, con su índice único parcial.

Ver [data-model.md](./data-model.md).

**Testing**: Vitest.
- **Backend**: Supertest y `MongoMemoryReplSet`.
- **Frontend**: React Testing Library, con la cámara mockeada.

**Target Platform**: la de la 001. La cámara necesita HTTPS (Railway lo da) o `localhost`.

**Project Type**: aplicación web (API REST + SPA), dentro del monorepo existente.

**Performance Goals**:
- La búsqueda por código es una consulta por índice único, muy por debajo de los 200 ms.
- El relleno de códigos al arrancar es una pasada única sobre las reservas sin código.

**Constraints**:
- Ningún archivo pasa de 300 líneas.
- Sin estilos en línea: el QR usa atributos del SVG.
- `qr-scanner` se carga con `import()` solo al abrir el diálogo de escaneo.

**Scale/Scope**: 3 historias, 1 endpoint nuevo, 2 diálogos nuevos y cambios en `Reservation`, `reservationService`, `accountService`, `server.js`, `MyReservationsPage`, `AdminReservationsPage` y `PrivacyPage`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Estado |
|-----------|----------------|--------|
| I. Stack definido | Mismo stack. Las dos librerías nuevas son estables y no sustituyen a ninguna parte del stack. | ✅ |
| II. Seguridad (NON-NEGOTIABLE) | Código con `crypto.randomInt` (R1). `byCode` con `authenticate` y `requireRole('admin')` antes del validador y del límite de peticiones (R5). El código se normaliza y se valida con una expresión cerrada antes de consultar, sin interpolarlo en filtros. | ✅ |
| III. MongoDB + Mongoose | Campo validado en el esquema y unicidad con un índice de Mongoose. | ✅ |
| IV. Rendimiento | Búsqueda por índice único. El relleno corre una sola vez al arrancar. | ✅ |
| V. Código y estructura | Ruta `byCode` en `camelCase` y campo `pickup_code` en `snake_case`. Lógica del código en `services/pickupCodeService.js` y `utils/pickupCode.js`, con diálogos en archivos aparte. | ✅ |
| VI. Testing ≥ 70 % | Integración de `byCode`, del código al crear, de la exportación y del relleno. Pruebas unitarias del generador y del normalizador. Pruebas de los diálogos con mocks (R9). | ✅ |
| VII. Auditoría | Las transiciones del diálogo usan los endpoints auditados de la 001. Consultar no se audita, igual que listar. | ✅ |
| Licencias | `qrcode-generator` y `qr-scanner` son MIT. `qr-scanner` solo trae `@types/offscreencanvas` (MIT). Se comprueba con `npm run licenses`. | ✅ |
| Privacidad (GDPR) | El QR solo lleva el código. Las imágenes de la cámara no salen del navegador. Se actualiza `/privacidad` (FR-028). El código va en la exportación (FR-011). | ✅ |
| Sin estilos en línea | QR dibujado con atributos `fill` y `d` del SVG. | ✅ |
| CI | Las pruebas nuevas usan Mongo en memoria y mocks de la cámara. | ✅ |

**Resultado antes de la fase 0**: PASA.

**Resultado después de la fase 1**: PASA. La CSP de `helmet` solo se toca si el *worker* de `qr-scanner` lo exige (R8), y en ese caso se añade `worker-src 'self' blob:`. Esa directiva no afecta a los scripts de la página.

## Project Structure

### Documentation (this feature)

```text
specs/003-reservation-qr/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── rest-api.md      # pickup_code y GET /reservations/byCode/:code
│   └── ui-routes.md     # Diálogos en Mis reservas y en Reservas (admin)
├── checklists/
│   └── requirements.md  # Calidad de la spec
└── tasks.md             # Fase 2 (/speckit-tasks)
```

### Source Code (repository root)

Solo se listan los archivos nuevos (+) y los que cambian (~).

```text
backend/
├── src/
│   ├── models/Reservation.js              ~ pickup_code + índice único parcial
│   ├── utils/pickupCode.js                + alfabeto, generatePickupCode, normalizePickupCode, PICKUP_CODE_PATTERN
│   ├── services/
│   │   ├── pickupCodeService.js           + ensurePickupCodes, isPickupCodeConflict
│   │   ├── reservationService.js          ~ reintento ante E11000; toPublic con pickup_code; findByPickupCode
│   │   └── accountService.js              ~ pickup_code en la exportación
│   ├── validators/reservationValidators.js ~ pickupCodeParamSchema
│   ├── middlewares/rateLimit.js           ~ createLookupRateLimit
│   ├── controllers/reservationsController.js ~ findByCode
│   ├── routes/reservationsRoutes.js       ~ GET /byCode/:code
│   └── server.js                          ~ await ensurePickupCodes() al arrancar
└── tests/
    ├── unit/utils/pickupCode.test.js      +
    └── integration/reservations.pickupCode.test.js +

frontend/
├── src/
│   ├── utils/pickupCode.js                + normalizePickupCode (mismas reglas que el backend)
│   ├── services/reservationsService.js    ~ findReservationByCode
│   ├── components/
│   │   ├── QrCode.jsx                     + SVG con qrcode-generator
│   │   ├── PickupQrDialog.jsx             + diálogo del cliente
│   │   ├── ScanReservationDialog.jsx      + diálogo de búsqueda (admin)
│   │   └── QrCameraScanner.jsx            + cámara con qr-scanner (historia 3)
│   └── pages/
│       ├── MyReservationsPage.jsx         ~ botón «Mostrar QR»
│       ├── admin/AdminReservationsPage.jsx ~ botón «Escanear reserva»
│       └── PrivacyPage.jsx                ~ código de recogida y cámara
└── tests/ (utils, components y pages correspondientes)
```

**Structure Decision**: se mantiene el monorepo de la 001. La lógica del código se reparte entre `utils/` (funciones puras, repetidas en el frontend) y `services/` (acceso a datos).

## Complexity Tracking

Sin excepciones a la constitución.
