# Implementation Plan: Notificaciones en la web

**Branch**: `004-notifications` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

## Summary

Colección `notifications` que se rellena dentro de las transiciones de reserva (lista, cancelada, caducada) y desde el job de caducidad («caduca pronto»). Router `/api/notifications` solo para usuarios. Campana en la cabecera con contador consultado cada 60 s y panel con las 10 últimas; «Mostrar QR» abre el QR de la feature 003 en «Mis reservas». Detalle en [research.md](./research.md).

## Technical Context

- **Stack**: el de la 001, sin dependencias nuevas.
- **Storage**: colección nueva `notifications` ([data-model.md](./data-model.md)).
- **Testing**: Vitest, Supertest con `MongoMemoryReplSet` y React Testing Library.
- **Performance**: el contador es un `countDocuments` sobre `{user_id, read_at}`; cada 60 s por pestaña visible.
- **Constraints**: 300 líneas por archivo; sin estilos en línea; estado con hooks locales.

## Constitution Check

| Principio | Cómo se cumple | Estado |
|-----------|----------------|--------|
| I. Stack | Sin dependencias nuevas. | ✅ |
| II. Seguridad | Rutas con `authenticate` y `requireRole('user')`; toda consulta filtra por `req.user._id`; ids validados con `objectIdSchema`. | ✅ |
| III. MongoDB + Mongoose | Modelo con esquema, índices y TTL. | ✅ |
| IV. Rendimiento | Consultas por índice; contador ligero. | ✅ |
| V. Código | Ruta en `camelCase`, campos en `snake_case`, archivos separados. | ✅ |
| VI. Testing | Integración del router y de la creación en cada transición y del job; pruebas de la campana y del enlace al QR. | ✅ |
| VII. Auditoría | Las transiciones siguen auditadas; leer notificaciones no se audita. | ✅ |
| Privacidad | Exportación, borrado con la cuenta, TTL de 90 días y `/privacidad` actualizada. | ✅ |

**Resultado**: PASA antes y después del diseño.

## Project Structure

```text
backend/src/
├── models/Notification.js                 +
├── models/index.js                        ~ registra Notification
├── services/notificationService.js        + notifyTransition, notifyExpiringSoon, list, count, markRead, markAllRead
├── services/reservationTransitions.js     ~ llama a notifyTransition
├── services/accountService.js             ~ borra y exporta notificaciones
├── jobs/expireReservations.js             ~ notifyExpiringSoon tras caducar
├── controllers/notificationsController.js +
├── routes/notificationsRoutes.js          +
└── routes/index.js                        ~ monta /notifications

frontend/src/
├── services/notificationsService.js       +
├── hooks/useUnreadNotifications.js        +
├── components/NotificationBell.jsx        +
├── components/NotificationItem.jsx        +
├── components/Layout.jsx                  ~ añade la campana
├── pages/MyReservationsPage.jsx           ~ ?qr=<id>
└── pages/PrivacyPage.jsx                  ~ notificaciones
```

## Complexity Tracking

Sin excepciones.
