# Research: Notificaciones en la web

## R1. Dónde se crean

**Decisión**: en `applyTransition` (`services/reservationTransitions.js`), dentro de la misma sesión de transacción, con `notifyTransition(reservation, updated, to, reason, session)` de `services/notificationService.js`:

| Transición | Tipo | Condición |
|------------|------|-----------|
| `ready` | `reservation_ready` | siempre |
| `cancelled` | `reservation_cancelled` | `reason` distinto de `user` y `account_deleted` |
| `expired` | `reservation_expired` | siempre |

**Por qué**: todas las transiciones (rutas, cascadas, job de caducidad, borrado de cuenta) pasan por `applyTransition`. Así nada se escapa y la notificación se confirma o se deshace con el cambio de estado (FR-005).

## R2. «Caduca pronto»

**Decisión**: `notifyExpiringSoon(now)` en el mismo `setInterval` del job de caducidad (`jobs/expireReservations.js`), después de `runExpiration`. Busca reservas `ready` activas con `expires_at` en `(now, now + 24 h]` (índice `{is_active, expires_at}` existente), descarta las que ya tienen ese aviso y crea las que faltan con `insertMany({ ordered: false })`, ignorando los `E11000`.

**Por qué**: el índice único `{reservation_id, type}` (R3) garantiza un aviso por reserva aunque corran dos instancias (FR-006, SC-005). No hace falta un campo nuevo en `Reservation`.

## R3. Modelo

`Notification` (`notifications`): `user_id`, `type`, `reservation_id`, `book_title`, `store_name`, `expires_at`, `cancel_reason`, `read_at`, `created_at`.

- Índice `{ user_id: 1, created_at: -1 }` para la lista.
- Índice `{ user_id: 1, read_at: 1 }` para el contador.
- Índice único `{ reservation_id: 1, type: 1 }` (FR-006).
- Índice TTL sobre `created_at` con `expireAfterSeconds` de 90 días (FR-009).

Se copian título y librería, como en `Reservation`, para no depender de documentos borrados.

## R4. API

Router `/api/notifications` con `authenticate` y `requireRole('user')`:

- `GET /` página (`limit` por defecto 10) y `unread_count`.
- `GET /unreadCount` solo el número: es lo que se consulta cada 60 s.
- `POST /:id/read` (204, filtro por `user_id`: una ajena da 404).
- `POST /readAll` (204).

## R5. Contador en el frontend

`hooks/useUnreadNotifications.js`: pide el número al montar, al cambiar `pathname` y cada 60 s con `setInterval`, saltándose las vueltas con `document.hidden`; vuelve a pedir en `visibilitychange`. El estado se actualiza solo en callbacks asíncronos (reglas de `react-hooks` 7). `NotificationBell` lo recarga tras marcar como leídas.

## R6. Enlace al QR

«Mostrar QR» enlaza a `/me/reservations?qr=<id>`. `MyReservationsPage` deriva la reserva a mostrar del parámetro (sin `useEffect`): si está entre las reservas cargadas y activa, abre `PickupQrDialog`; si no, muestra «Esa reserva ya no está activa». Al cerrar, se quita el parámetro. Así el QR siempre refleja el estado actual, sin copiar el código en la notificación.

**Limitación aceptada**: si la reserva no está en la primera página de «Mis reservas» (más de 20 reservas más recientes), se muestra el aviso. Con el límite de 5 activas, una reserva activa casi siempre está en la primera página.

## R7. Cuenta y privacidad

`deleteAccountCascade` borra las notificaciones. `buildAccountExport` añade `notifications` (tipo, libro, librería, fechas y si está leída). `/privacidad` añade las notificaciones y su conservación de 90 días.
