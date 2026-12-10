# Feature Specification: Notificaciones en la web

**Feature Branch**: `004-notifications`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Cuando el administrador aprueba la reserva quiero que llegue una notificación. Opción A: notificaciones dentro de Bookia, con una campana en la cabecera con contador; avisos de reserva lista para recoger (con «Mostrar QR»), cancelada por la tienda y a punto de caducar; el contador se actualiza al navegar y cada 60 s; el administrador no tiene campana; las notificaciones van en la descarga de datos, se borran con la cuenta y se mencionan en /privacidad."

## Contexto

Hoy, cuando la tienda marca una reserva como lista, cancela una reserva o esta caduca, el cliente solo se entera si abre «Mis reservas». Esta feature avisa dentro de Bookia con una campana en la cabecera. El aviso de «tu libro está listo» enlaza con el QR de recogida de la feature 003. Enviar correos o notificaciones push del sistema queda fuera de alcance.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Saber que mi libro está listo (Priority: P1)

Ana reservó un libro. Cuando la tienda la marca como lista, en la cabecera de Bookia aparece la campana con un «1». Ana la abre y ve «Tu libro está listo: «Cien años de soledad» te espera en Librería Centro hasta el 12/12», con el botón «Mostrar QR», que la lleva a su QR de recogida.

**Why this priority**: Es lo que pidió el usuario: enterarse de que puede ir a recoger el libro.

**Independent Test**: Con una reserva pendiente, marcarla como lista desde la administración, entrar con la cuenta del cliente, ver el contador, abrir la campana y pulsar «Mostrar QR».

**Acceptance Scenarios**:

1. **Given** una reserva pendiente de Ana, **When** un administrador la marca como lista, **Then** Ana tiene una notificación nueva sin leer de tipo «Tu libro está listo», con el libro, la librería y el plazo de recogida.
2. **Given** Ana con una notificación sin leer, **When** ve cualquier página con sesión iniciada, **Then** la campana de la cabecera muestra el número de notificaciones sin leer, y el lector de pantalla lo anuncia («Notificaciones, 1 sin leer»).
3. **Given** Ana con la página abierta, **When** la tienda marca su reserva como lista, **Then** el contador se actualiza como mucho en 60 segundos, o al cambiar de página, sin recargar.
4. **Given** la campana abierta, **When** Ana pulsa «Mostrar QR» en el aviso de «listo», **Then** va a «Mis reservas» con el diálogo del QR de esa reserva abierto, y el aviso queda leído.
5. **Given** el enlace del QR de una reserva que ya no está activa, **When** Ana lo abre, **Then** ve el aviso «Esa reserva ya no está activa» y no se abre ningún QR.

---

### User Story 2 - Leer y gestionar mis notificaciones (Priority: P1)

Ana abre la campana: ve sus notificaciones de la más reciente a la más antigua, con las no leídas destacadas. Al abrir una, queda leída. Con «Marcar todo como leído» el contador desaparece.

**Why this priority**: Sin marcar como leídas, el contador no sirve.

**Independent Test**: Con varias notificaciones, abrir la campana, abrir una, comprobar que el contador baja, y marcar todo como leído.

**Acceptance Scenarios**:

1. **Given** notificaciones de Ana, **When** abre la campana, **Then** ve las 10 más recientes, de la más nueva a la más antigua, con su fecha, y las no leídas marcadas con un punto y un texto para lectores de pantalla.
2. **Given** una notificación sin leer, **When** Ana pulsa su enlace, **Then** queda leída y el contador baja en uno.
3. **Given** notificaciones sin leer, **When** pulsa «Marcar todo como leído», **Then** todas quedan leídas y la campana no muestra número.
4. **Given** Ana sin notificaciones, **When** abre la campana, **Then** ve «No tienes notificaciones».
5. **Given** la campana abierta, **When** pulsa Escape o fuera del panel, **Then** el panel se cierra; con Escape el foco vuelve a la campana.

---

### User Story 3 - Enterarme de cancelaciones y plazos (Priority: P2)

Si la tienda cancela una reserva de Ana (o se cancela porque se retiró el libro o cerró la tienda), Ana recibe «Reserva cancelada» con el motivo. Un día antes de que venza el plazo de recogida recibe «Tu reserva caduca pronto». Si caduca, recibe «Reserva caducada».

**Why this priority**: Completa los avisos, pero lo principal es el «listo».

**Independent Test**: Cancelar una reserva desde la administración y comprobar el aviso; dejar una reserva lista a menos de 24 h de su plazo y comprobar el aviso de «caduca pronto».

**Acceptance Scenarios**:

1. **Given** una reserva activa de Ana, **When** un administrador la cancela, o se borra su libro o su tienda, **Then** Ana recibe «Reserva cancelada» con el libro y el motivo.
2. **Given** una reserva activa, **When** la cancela la propia Ana, **Then** no recibe ninguna notificación.
3. **Given** una reserva lista cuyo plazo vence en menos de 24 horas, **When** pasa la comprobación periódica, **Then** Ana recibe una sola vez «Tu reserva caduca pronto», con la fecha límite y «Mostrar QR».
4. **Given** una reserva activa, **When** vence su plazo, **Then** Ana recibe «Reserva caducada».

---

### Edge Cases

- La comprobación de «caduca pronto» corre varias veces o en dos instancias: cada reserva recibe ese aviso como mucho una vez.
- Una reserva caduca a la vez que la tienda la marca como recogida: solo una transición prospera y solo se crea su notificación.
- La notificación se crea en la misma transacción que el cambio de estado: si este falla, no hay notificación.
- El administrador no reserva: no tiene campana. La API rechaza sus peticiones de notificaciones como las de cualquier otro rol que no sea usuario.
- La sesión caduca mientras la página consulta el contador: se trata como cualquier otra petición con sesión caducada.
- Ana marca como leída una notificación de otra persona (manipulando la petición): no se encuentra y no cambia nada.
- Las notificaciones de más de 90 días se borran solas.
- Al borrar la cuenta se borran sus notificaciones; al desactivarla se conservan.
- La pestaña está en segundo plano: no se consulta el contador hasta que vuelve a estar visible.

## Requirements *(mandatory)*

### Functional Requirements

**Creación**

- **FR-001**: Al pasar una reserva a «lista para recoger», el sistema MUST crear para su titular una notificación «reserva lista», con el título del libro, la librería y la fecha límite de recogida.
- **FR-002**: Al cancelarse una reserva por cualquier motivo que no sea la propia persona ni el borrado de su cuenta, MUST crearse una notificación «reserva cancelada» con el motivo.
- **FR-003**: Cuando a una reserva lista le queden menos de 24 horas para su plazo, MUST crearse una notificación «caduca pronto», una sola vez por reserva.
- **FR-004**: Al caducar una reserva, MUST crearse una notificación «reserva caducada».
- **FR-005**: Cada notificación MUST crearse en la misma operación todo-o-nada que el cambio de estado que la provoca.
- **FR-006**: No MUST haber dos notificaciones del mismo tipo para la misma reserva.

**Consulta**

- **FR-007**: Un usuario MUST poder ver sus notificaciones, de la más reciente a la más antigua, y saber cuántas tiene sin leer. MUST NOT ver las de otras personas.
- **FR-008**: Un usuario MUST poder marcar una notificación como leída y todas a la vez.
- **FR-009**: Las notificaciones MUST borrarse solas a los 90 días.

**Interfaz**

- **FR-010**: Con sesión de usuario, la cabecera MUST mostrar una campana con el número de no leídas (nada si no hay; «9+» si hay más de 9). El administrador MUST NOT verla.
- **FR-011**: El número MUST actualizarse al cargar la página, al cambiar de página y cada 60 segundos mientras la pestaña esté visible.
- **FR-012**: La campana MUST abrir un panel con las 10 más recientes y «Marcar todo como leído». El panel MUST cerrarse con Escape, al pulsar fuera y al navegar, como el menú de usuario.
- **FR-013**: Los avisos de «reserva lista» y «caduca pronto» MUST ofrecer «Mostrar QR», que lleva a «Mis reservas» con el QR de esa reserva abierto. Los demás MUST enlazar a «Mis reservas».
- **FR-014**: Abrir el enlace de una notificación MUST marcarla como leída.
- **FR-015**: Textos en español; campana y panel accesibles con teclado y lector de pantalla, usables a 360 px y en modo oscuro.

**Privacidad**

- **FR-016**: La descarga de datos de «Mi cuenta» MUST incluir las notificaciones. Borrar la cuenta MUST borrarlas. La política de privacidad MUST describirlas y su plazo de conservación.

### Key Entities

- **Notificación**: aviso para una persona sobre una de sus reservas. Tipo (lista, cancelada, caduca pronto, caducada), reserva, copia del título del libro y de la librería, fecha límite (si aplica), motivo de cancelación (si aplica), fecha de creación y fecha de lectura.

## Success Criteria *(mandatory)*

- **SC-001**: El 100 % de las reservas marcadas como listas genera exactamente una notificación para su titular.
- **SC-002**: Un cliente con la página abierta ve el contador actualizado en menos de 60 segundos desde que la tienda marca su reserva como lista.
- **SC-003**: Desde la campana, el cliente llega a su QR de recogida en 2 pulsaciones.
- **SC-004**: Ninguna persona ve ni modifica notificaciones de otra.
- **SC-005**: Ninguna reserva recibe dos avisos de «caduca pronto».

## Assumptions

- Solo avisos dentro de la web: sin correo ni notificaciones push, como eligió el usuario.
- La consulta periódica (60 s) basta; no hace falta una conexión en tiempo real.
- El aviso de «caduca pronto» solo se da en reservas listas: las pendientes dependen de la tienda.
- 90 días de conservación bastan para un aviso; la información completa sigue en «Mis reservas».
- Se reutilizan la sesión, los roles, las transiciones de reservas y el job de caducidad de la feature 001, y el QR de la 003.
