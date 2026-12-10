# Data Model: Notificaciones en la web

## Notification (`notifications`) — nueva

| Campo | Tipo | Reglas |
|-------|------|--------|
| `user_id` | ObjectId → User | obligatorio |
| `type` | String | `reservation_ready`, `reservation_cancelled`, `reservation_expiring`, `reservation_expired` |
| `reservation_id` | ObjectId → Reservation | obligatorio |
| `book_title` | String | copia de la reserva |
| `store_name` | String | copia de la reserva |
| `expires_at` | Date \| null | plazo de recogida (lista y caduca pronto) |
| `cancel_reason` | String \| null | motivo (cancelada) |
| `read_at` | Date \| null | `null` = sin leer |
| `created_at`, `updated_at` | Date | marcas de Mongoose |

Índices: `{user_id, created_at: -1}`, `{user_id, read_at}`, único `{reservation_id, type}` y TTL de 90 días sobre `created_at`.

## Cambios en la exportación (feature 002)

Añade `notifications: [{ type, book_title, store_name, expires_at, cancel_reason, read, created_at }]`.

## Borrado de cuenta (feature 002)

`Notification.deleteMany({ user_id })` dentro de la misma transacción.
