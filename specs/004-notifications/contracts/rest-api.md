# Contrato REST: Notificaciones

Base `/api/notifications`. Todas exigen sesión y rol `user` (401 sin sesión, 403 a un administrador).

`Notification` = `{"id", "type", "reservation_id", "book_title", "store_name", "expires_at", "cancel_reason", "read", "created_at"}`

| Método y ruta | Entrada | Respuesta |
|---------------|---------|-----------|
| `GET /notifications` | `page?`, `limit?` (1–50, por defecto 10) | `200` página de `Notification`, de la más reciente a la más antigua, y `"unread_count"` |
| `GET /notifications/unreadCount` | — | `200 {"unread_count": n}` |
| `POST /notifications/:id/read` | — | `204`. `404` si no existe o es de otra persona. Idempotente. |
| `POST /notifications/readAll` | — | `204`. Idempotente. |

`GET /account/export` añade `notifications`.
