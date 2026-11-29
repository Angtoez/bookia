# Validación manual (T046)

Recorrido de los 6 pasos de [`quickstart.md`](../quickstart.md) § Recorrido manual, hecho el 29/11/2026.

Se usó la SPA local (`vite`, http://localhost:5173) contra una API local con una base de datos en memoria (`MongoMemoryReplSet`, sembrada con `npm run seed` y `npm run seed:demo`). Así no se tocaron los datos de Atlas, que comparten local y producción. La cuenta de prueba tenía una reserva activa («Pedro Páramo») y un favorito («Cien años de soledad»).

Los pasos 1, 2, 4 y 5 se hicieron en la SPA. La segunda sesión del paso 3 y las comprobaciones de administrador de los pasos 1, 5 y 6 se hicieron con peticiones HTTP a la API.

## 1. Ver y cambiar el nombre

- [x] Mi cuenta muestra el correo, el rol («Usuario»), la fecha de alta y el nombre.
- [x] Al guardar un nombre nuevo sale «Nombre guardado» y la cabecera muestra el nuevo al momento.
- [x] En la auditoría hay una entrada `update` de la cuenta.

## 2. Cambiar la contraseña

- [x] Con la contraseña actual mal escrita, sale «La contraseña actual no es correcta» junto al campo.
- [x] Con una contraseña nueva sin números, sale el mensaje de la política junto al campo.
- [x] Con datos correctos sale «Contraseña cambiada» y la sesión sigue abierta.
- [x] Con la contraseña antigua, el inicio de sesión da `401`; con la nueva, `200`. Se comprobó con la API, sin cerrar sesión en la SPA.

## 3. Sesión en otro navegador

- [x] Una segunda sesión, abierta antes del cambio, recibe `401 UNAUTHENTICATED` en la siguiente petición. Se comprobó con la API: no se vio en un segundo navegador la redirección al inicio de sesión.

## 4. Descargar los datos

- [x] «Descargar mis datos» apunta a `/api/account/export`, que responde con `Content-Disposition: attachment; filename="bookia-mis-datos-2026-11-29.json"`.
- [x] El JSON trae `account` (nombre, correo, rol, fecha de alta), la reserva y el favorito. No hay contraseña, hash ni campos de seguridad.

## 5. Borrar la cuenta

- [x] «Borrar mi cuenta» explica las consecuencias en la sección y en el diálogo.
- [x] Con la contraseña mal escrita sale «La contraseña actual no es correcta» y la cuenta sigue (`GET /api/account` → `200`).
- [x] Con la buena, vuelves a la portada con el aviso. Al principio no ocurría (ver «Diferencias»); tras el arreglo, comprobado de nuevo en la SPA.
- [x] En la ficha del libro reservado, la unidad vuelve a estar disponible (de 1 a 2 en la tienda).
- [x] Iniciar sesión con esa cuenta da el mensaje genérico («Correo o contraseña incorrectos»).
- [x] Como administrador, la reserva aparece como `cancelled` con motivo `account_deleted` y sin usuario. El frontend lo muestra como «Cuenta eliminada» (`AdminReservationsPage.jsx`).
- [x] Como administrador, ninguna entrada de la auditoría contiene el nombre (antiguo o nuevo) ni el correo de la cuenta. Sus entradas aparecen con `user_deleted`.

## 6. Último administrador

- [x] Con un solo administrador activo, `DELETE /api/account` responde `409 LAST_ADMIN` con «No puedes borrar tu cuenta: eres el último administrador activo».

## Diferencias

- **Paso 5, al borrar la cuenta se acaba en el inicio de sesión, no en la portada.** Tras confirmar con la contraseña buena, la SPA lleva a `/login?next=%2Fme%2Faccount` sin el aviso «Tu cuenta se ha borrado». La cuenta sí se borra.
  Causa: `DeleteAccountSection.jsx` llama a `navigate('/')` y justo después a `clearSession()`. No hay ningún `401`. El router cambia la URL a `/`, pero aplica la nueva ruta en una transición de React. `clearSession()` es una actualización urgente y se pinta antes: React vuelve a pintar «Mi cuenta» sin sesión, y `RequireAuth` redirige a `/login?next=/me/account`.

  **Arreglado** en la rama `fix-borrar-cuenta-portada`. `DeleteAccountSection` espera a `navigate('/', { flushSync: true, … })` antes de llamar a `clearSession()`. `main.jsx` usa el `RouterProvider` de `react-router/dom`, que es el que aplica `flushSync`. La prueba de regresión está en `tests/components/DeleteAccountSection.test.jsx` y falla sin el arreglo.
