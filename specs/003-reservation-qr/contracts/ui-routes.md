# Contrato de interfaz: QR de recogida de reservas

No hay rutas nuevas. Cambian dos páginas.

## `/me/reservations` (Mis reservas)

- Cada reserva `pending` o `ready` tiene el botón «Mostrar QR» (`aria-label`: «Mostrar el QR de la reserva de «título»»), junto a «Cancelar».
- El botón abre `PickupQrDialog`, un `<dialog>` modal con:
  - el título «Tu código de recogida»;
  - el QR;
  - el código en texto monoespaciado y grande;
  - el libro, la librería y el precio;
  - el texto «Enséñalo en la tienda para recoger tu libro»;
  - el botón «Cerrar».
- Escape y «Cerrar» cierran el diálogo; el foco vuelve al botón que lo abrió.

## `/admin/reservations` (Reservas)

- Junto al título, el botón «Escanear reserva». Abre `ScanReservationDialog`, que contiene:
  - la vista de la cámara si está disponible, o el aviso «La cámara no está disponible: escribe el código»;
  - el campo «Código de la reserva» (con foco al abrir) y el botón «Buscar»;
  - el resultado: libro, usuario (nombre y correo, o «Cuenta eliminada»), librería, precio, estado, fecha de creación y plazo, y una sola acción, «Marcar lista» o «Marcar recogida», o un aviso si la reserva está cerrada;
  - una región `aria-live="polite"` que anuncia los resultados y los errores.
- Al cerrar el diálogo, la tabla se recarga.
