# Research: QR de recogida de reservas

Decisiones técnicas de la feature 003. Cada una indica qué se eligió, por qué y qué se descartó.

## R1. Formato y generación del código

**Decisión**: `BK-` + 8 caracteres del alfabeto `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (31 símbolos: sin 0, 1, I, L ni O), en dos grupos de 4. Cada carácter se elige con `crypto.randomInt(31)`, que es criptográficamente seguro y sin sesgo de módulo. Se guarda normalizado y con guiones (`BK-7F3K-9QXA`).

**Por qué**: 31⁸ ≈ 8,5 × 10¹¹ combinaciones (unos 39 bits). Con pocas reservas activas y la búsqueda limitada a administradores (R5), no se puede adivinar un código. Los grupos de 4 facilitan dictarlo, y quitar los caracteres ambiguos evita errores al escribirlo (FR-002).

**Descartado**:
- **Usar el `_id` de la reserva:** es predecible (marca de tiempo y contador) y largo.
- **UUID:** es demasiado largo para dictarlo o escribirlo.
- **`Math.random`:** no es criptográficamente seguro (FR-003).

## R2. Unicidad

**Decisión**: índice único sobre `reservations.pickup_code` con `partialFilterExpression: { pickup_code: { $type: 'string' } }`, para que los documentos antiguos sin código no choquen entre sí mientras se rellenan (R3). Al crear la reserva, el código se genera con un `default` del esquema. Si el `insert` falla con `E11000` en `pickup_code`, `createReservation` repite la transacción con otro código, hasta 3 veces.

**Por qué**: el índice garantiza la unicidad también con reservas simultáneas (FR-004). Una colisión es tan improbable que el reintento solo existe por corrección.

**Descartado**: comprobar con `exists` antes de insertar. Deja una carrera entre la comprobación y el `insert`.

## R3. Códigos para las reservas existentes

**Decisión**: `ensurePickupCodes()` en `services/pickupCodeService.js`. Recorre las reservas sin `pickup_code` y asigna a cada una un código con `updateOne({ _id, pickup_code: { $exists: false } }, { $set: … })`, reintentando con otro código ante `E11000`. Se ejecuta en `server.js` al arrancar, después de conectar y antes de abrir el puerto. Es idempotente: la segunda vez no encuentra ninguna reserva.

**Por qué**: Railway despliega en cada fusión y no hay un paso manual de migración. Hoy hay pocas reservas, así que la pasada es inmediata. El filtro `$exists: false` evita pisar un código si se arrancan dos instancias a la vez (FR-005).

**Descartado**:
- **Script manual (`npm run …`):** se puede olvidar ejecutarlo contra Atlas.
- **Generarlo al leer la reserva:** reparte escrituras por todas las lecturas.

## R4. Exposición del código

**Decisión**: `toPublic` (en `reservationService.js`) añade `pickup_code`. Se usa en `GET /reservations/mine`, que solo devuelve las del usuario de la sesión, en las respuestas de crear y cancelar, que solo puede hacer el titular o un administrador, y en las rutas de administración. Ninguna ruta pública devuelve reservas. `buildAccountExport` añade `pickup_code` a cada reserva (FR-011).

**Por qué**: cumple FR-010 sin un presentador nuevo. Los administradores ya ven todas las reservas.

## R5. Búsqueda por código

**Decisión**: `GET /api/reservations/byCode/:code`, con `authenticate` y `requireRole('admin')` antes que nada. Después vienen un límite de peticiones propio (`createLookupRateLimit`: 60 por minuto y por IP) y el validador. El validador normaliza el código (recorta espacios, pasa a mayúsculas, quita guiones y espacios interiores, comprueba el alfabeto y la longitud y lo vuelve a formatear como `BK-XXXX-XXXX`). Si no es válido responde `400 VALIDATION_ERROR`. La ruta expira antes las reservas vencidas de ese código (como `listAllReservations`) y responde con `toPublic` y el usuario poblado, o `404 NOT_FOUND` con «No hay ninguna reserva con ese código».

**Por qué**:
- La autorización va primero para que alguien sin rol no sepa nunca si un código existe (SC-006).
- El límite se aplica solo a los administradores, porque el resto ya se ha rechazado antes. Basta para un mostrador (una lectura cada segundo como mucho) y frena un barrido masivo (FR-021).
- La normalización está en el servidor y se repite en `frontend/utils/pickupCode.js`, como `isbn.js` (FR-014). La ruta usa `camelCase` (`byCode`), como el resto de la API.

**Descartado**: `GET /reservations?code=…`. Mezcla un filtro exacto con la lista paginada y complica la respuesta 404.

## R6. Acciones desde el diálogo

**Decisión**: el diálogo reutiliza `markReady` y `markPickedUp` de `services/reservationsService.js` (`POST /:id/ready` y `/:id/pickup`). No hay endpoints nuevos de transición (FR-018). Un `409` (la reserva cambió de estado, o caducó) se muestra con `ErrorMessage` y el diálogo vuelve a buscar el código para enseñar el estado real.

## R7. Dibujar el QR

**Decisión**: `qrcode-generator` 2.0.4 (MIT, sin dependencias). `QrCode.jsx` crea la matriz con nivel de corrección `M` y la dibuja como un único `<path>` dentro de un `<svg>` en JSX, con fondo blanco (`#fff`) y módulos negros (`#000`) fijos, y un margen de 4 módulos (FR-008, FR-009). El SVG lleva `role="img"` y `aria-label` con el código.

**Por qué**:
- Un `<svg>` en JSX no necesita `dangerouslySetInnerHTML` ni imágenes `data:`, y escala sin perder nitidez.
- Los colores van en atributos del SVG, no en `style`, así que cumplen la regla de ESLint del proyecto.
- El nivel `M` resiste reflejos y pantallas rayadas sin hacer el QR denso: con 12 caracteres sale de 21 × 21 módulos.
- Los colores no cambian con el modo oscuro, como las portadas.

**Descartado**: `qrcode` (MIT), que arrastra `yargs` y `pngjs`, que la SPA no usa.

## R8. Leer el QR con la cámara (historia 3)

**Decisión**: `qr-scanner` 1.4.2 (MIT). Usa `BarcodeDetector` si el navegador lo tiene y, si no, su propio decodificador en un *worker* que se carga como *chunk* de Vite desde el mismo origen. Se importa con `import()` dinámico al abrir el diálogo, para que no pese en el resto de la SPA. Comprobaciones:
- **CSP:** hay que comprobar al implementarla que funciona con la CSP de `helmet`. Si el *worker* necesita `worker-src 'self' blob:`, se añade esa directiva a `app.js`.
- **Licencias:** `npm run licenses` debe seguir pasando.

**Fallback**: si `QrScanner.hasCamera()` es `false`, `start()` falla o se deniega el permiso, se muestra el aviso y queda el campo de texto (FR-025). La cámara se detiene con `destroy()` al cerrar el diálogo o desmontar el componente (FR-026). El último código leído se recuerda 3 s para no buscarlo dos veces (FR-023).

**Descartado**:
- **Solo `BarcodeDetector`:** no existe en Firefox ni en Safari de escritorio.
- **`html5-qrcode`:** trae su propia interfaz con estilos en línea.

## R9. Pruebas

- **Backend (integración)**:
  - La reserva nueva tiene un código con el formato correcto.
  - Dos reservas tienen códigos distintos.
  - `GET /mine` lo devuelve.
  - `ensurePickupCodes` rellena las reservas antiguas y es idempotente.
  - `byCode`: devuelve 200 a un admin; 401 sin sesión; 403 a un usuario, exista o no el código; 400 con un formato no válido; 404 si no existe; acepta minúsculas y sin guiones; y devuelve 429 al pasar del límite.
  - La exportación lleva `pickup_code`.
- **Backend (unidad)**:
  - `generatePickupCode` (formato y alfabeto).
  - `normalizePickupCode`.
  - Reintento ante `E11000`, con el modelo mockeado.
- **Frontend**:
  - `utils/pickupCode.test.js`.
  - `QrCode.test.jsx`: dibuja un `path` con el `aria-label`.
  - `MyReservationsPage.test.jsx`: el botón solo aparece en las reservas activas, el diálogo enseña los datos y se cierra.
  - `ScanReservationDialog.test.jsx`, con el servicio mockeado: buscar, normalizar, acción según el estado, aviso en las cerradas y 404.
  - La cámara se mockea: jsdom no tiene `getUserMedia`, así que se prueba el *fallback*.
