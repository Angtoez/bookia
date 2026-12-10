---

description: "Lista de tareas de la feature 004-notifications"
---

# Tasks: Notificaciones en la web

**Input**: documentos de `specs/004-notifications/`. Pruebas obligatorias (principio VI).

## Phase 1: Foundational

- [X] T001 Crea `backend/src/models/Notification.js` ([data-model](./data-model.md)) y regístralo en `models/index.js`.
- [X] T002 Crea `backend/src/services/notificationService.js` con `notifyTransition` ([R1](./research.md#r1-dónde-se-crean)) y llámalo desde `applyTransition`.
- [X] T003 Pruebas de integración en `backend/tests/integration/notifications.test.js`: lista (admin), cancelada por admin, por cascada (libro borrado) y no por el usuario ni por borrado de cuenta; caducada; una transición fallida no crea notificación.

## Phase 2: User Story 1 y 2 - Campana, lista y leídas (P1) 🎯 MVP

- [X] T004 Router `/api/notifications` ([contrato](./contracts/rest-api.md)), controlador y funciones de consulta del servicio.
- [X] T005 Pruebas de la API: 401, 403 al admin, orden, `unread_count`, `read` ajena da 404, `readAll`, `limit`.
- [X] T006 `frontend/src/services/notificationsService.js` y `hooks/useUnreadNotifications.js` ([R5](./research.md#r5-contador-en-el-frontend)).
- [X] T007 `NotificationBell.jsx` y `NotificationItem.jsx` ([ui-routes](./contracts/ui-routes.md)); añádela a `Layout.jsx`.
- [X] T008 `MyReservationsPage`: `?qr=<id>` ([R6](./research.md#r6-enlace-al-qr)).
- [X] T009 Pruebas: `NotificationBell.test.jsx` (contador, 9+, panel, marcar leídas, admin sin campana, Escape) y `MyReservationsPage` con `?qr=`.

## Phase 3: User Story 3 - Caduca pronto (P2)

- [X] T010 `notifyExpiringSoon` en el servicio y en el job ([R2](./research.md#r2-caduca-pronto)).
- [X] T011 Pruebas: crea un aviso por reserva lista a menos de 24 h, ninguno para pendientes ni para las que vencen más tarde, y no repite.

## Phase 4: Privacidad y cierre

- [X] T012 Exportación y borrado de cuenta ([R7](./research.md#r7-cuenta-y-privacidad)), con pruebas.
- [X] T013 `/privacidad`.
- [X] T014 `npm run lint`, `npm test`, `npm run build`; contrato de la 001; `README.md` y `CLAUDE.md`.
- [X] T015 Recorrido del [quickstart](./quickstart.md) en el navegador.
