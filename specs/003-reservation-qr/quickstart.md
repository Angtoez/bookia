# Quickstart: QR de recogida de reservas

Recorrido manual. Hazlo contra una base de datos en memoria, nunca contra Atlas.

1. `npm run dev`. Al arrancar, la API asigna código a las reservas que no lo tienen.
2. Con un usuario registrado, reserva un libro. En «Mis reservas», pulsa «Mostrar QR»:
   - ves el QR, `BK-XXXX-XXXX`, el libro, la librería y el precio;
   - el QR, leído con la cámara del móvil, da el mismo código;
   - en modo oscuro, el QR sigue siendo negro sobre blanco.
3. Cancela otra reserva: ya no tiene el botón «Mostrar QR».
4. En «Mi cuenta», descarga tus datos: cada reserva lleva `pickup_code`.
5. Con un administrador, en Administración → Reservas, pulsa «Escanear reserva»:
   - escribe el código en minúsculas y sin guiones y pulsa Intro: aparece la reserva con «Marcar lista»;
   - márcala: el diálogo lo confirma y el campo queda vacío;
   - vuelve a buscarla: ahora ofrece «Marcar recogida»; márcala;
   - búscala otra vez: aviso «Recogida», sin acción;
   - busca `BK-2222-2222`: «No hay ninguna reserva con ese código».
6. En un móvil, da permiso a la cámara y apunta al QR del paso 2: aparece la reserva. Deniega el permiso: queda el campo de texto.
7. A 360 px de ancho y en modo oscuro, los dos diálogos se ven completos y sin desplazamiento horizontal.
