# Contrato REST: QR de recogida de reservas

Cambios sobre `specs/001-book-catalog-stores/contracts/rest-api.md` § Reservas. Base `/api`, JSON en `snake_case`.

## `Reservation`

Añade `"pickup_code": "BK-7F3K-9QXA"`. Lo devuelven las mismas rutas que ya devolvían `Reservation`. Todas son del titular o de un administrador ([R4](../research.md#r4-exposición-del-código)).

## Endpoint nuevo

| Método y ruta | Acceso | Entrada | Respuesta |
|---------------|--------|---------|-----------|
| `GET /reservations/byCode/:code` | admin | `code`: el código en mayúsculas o minúsculas, con o sin guiones | `200 Reservation` con `user: {"id","name","email"}` o `user: null` si la cuenta se borró. `400 VALIDATION_ERROR` si el formato no es válido. `404 NOT_FOUND` («No hay ninguna reserva con ese código»). `401` sin sesión. `403` si no es admin, exista o no el código. `429 TOO_MANY_REQUESTS` al pasar de 60 peticiones por minuto. |

Una reserva activa con el plazo vencido se devuelve ya como `expired`, como en el resto de rutas.

Las acciones siguen siendo `POST /reservations/:id/ready` y `POST /reservations/:id/pickup`, sin cambios.

## `GET /account/export` (feature 002)

Cada reserva añade `pickup_code`.
