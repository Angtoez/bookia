# Contrato de interfaz: Notificaciones

## Cabecera (`Layout.jsx`)

`NotificationBell` entre el interruptor de tema y el menú de usuario, solo con sesión de rol `user`.

- Botón con icono de campana, `aria-expanded`, y nombre accesible «Notificaciones» o «Notificaciones, N sin leer». Insignia con N (o «9+»).
- Panel (como `UserMenu`): título «Notificaciones», «Marcar todo como leído» si hay sin leer, y la lista de las 10 más recientes. Cada una: punto de «sin leer» (con texto oculto «Sin leer»), título según tipo, texto con libro, librería y fecha, fecha relativa de creación y su enlace.
- En móvil el panel ocupa casi todo el ancho.

| Tipo | Título | Enlace |
|------|--------|--------|
| `reservation_ready` | Tu libro está listo | «Mostrar QR» → `/me/reservations?qr=<reservation_id>` |
| `reservation_expiring` | Tu reserva caduca pronto | «Mostrar QR» → igual |
| `reservation_cancelled` | Reserva cancelada | «Ver mis reservas» → `/me/reservations` |
| `reservation_expired` | Reserva caducada | «Ver mis reservas» → `/me/reservations` |

## `/me/reservations?qr=<id>`

Abre el QR de esa reserva si está activa entre las cargadas; si no, avisa «Esa reserva ya no está activa». Cerrar el diálogo quita `qr` de la URL.
