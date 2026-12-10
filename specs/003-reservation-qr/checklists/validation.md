# Recorrido manual: QR de recogida de reservas

**Fecha**: 09/12/2026 · **Entorno**: `MongoMemoryReplSet` en local (nunca Atlas), SPA compilada servida por la API en el puerto 3999, Chrome en Windows (sin `BarcodeDetector`, con una webcam).

| Paso del [quickstart](../quickstart.md) | Resultado |
|---|---|
| 1. Al arrancar, las reservas sin código lo reciben | ✅ (pruebas de integración de `ensurePickupCodes`) |
| 2. «Mostrar QR»: QR, código, libro, librería y precio; negro sobre blanco en modo oscuro | ✅ (PR #17) |
| 2. El QR se lee y da el mismo código | ✅ `qr-scanner`, con su *worker* (este Chrome no tiene `BarcodeDetector`), decodificó el QR del diálogo como `BK-4MME-G8EU`, el código de la reserva |
| 3. Una reserva cancelada no tiene «Mostrar QR» | ✅ (PR #17) |
| 4. La descarga de datos lleva `pickup_code` | ✅ (pruebas de integración) |
| 5. «Escanear reserva»: código en minúsculas y sin guiones, «Marcar lista», «Marcar recogida», aviso sin acción y código inexistente | ✅ (PR #18); repetido con la cámara encendiéndose: el campo de texto sigue funcionando |
| 6. Cámara: al abrir el diálogo, Chrome pide permiso y se ve «Encendiendo la cámara…» | ✅ |
| 6. Cámara con permiso, apuntando al QR desde un móvil | ⏳ Pendiente de probar en un dispositivo real: el permiso de cámara lo concede la persona, no el agente. La decodificación y la CSP (`worker-src 'self' blob:`) están comprobadas, sin errores en la consola |
| 6. Sin cámara o con el permiso denegado queda el campo de texto | ✅ (pruebas de `QrCameraScanner`) |
| 7. A 360 px, diálogo completo (313 px de ancho, vídeo de 265×199) y sin desplazamiento horizontal | ✅ |
