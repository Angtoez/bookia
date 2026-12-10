# Feature Specification: QR de recogida de reservas

**Feature Branch**: `003-reservation-qr`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "QR de recogida de reservas. Cuando un usuario crea una reserva se le asigna un código de recogida único y aleatorio (formato BK-XXXX-XXXX, alfabeto sin caracteres ambiguos como 0/O o 1/I). En «Mis reservas», las reservas activas (pendiente o lista para recoger) tienen un botón «Mostrar QR» que abre un diálogo con el QR (que contiene solo el código, sin URL ni datos personales), el código en texto, el título del libro, la tienda, el precio y un texto «Enséñalo en la tienda para recoger tu libro». Las reservas recogidas, canceladas o caducadas no muestran QR. Solo el dueño de la reserva ve su código. En Administración → Reservas hay un botón «Escanear reserva» que abre un diálogo con la cámara para leer el QR y un campo de texto para escribir o pegar el código (también sirve para pistolas lectoras USB que teclean el código). Al encontrar la reserva se muestran libro, usuario, tienda, precio y estado, con la acción que toque según las transiciones actuales: «Marcar lista» si está pendiente, «Marcar recogida» si está lista; si está recogida, cancelada o caducada se avisa y no hay acción. Si la cámara no está disponible o se deniega el permiso, queda el campo de texto. Solo un administrador puede buscar por código, con límite de peticiones. Las reservas existentes reciben código. No cambian las reglas de transición de estados. El código aparece en la descarga de datos de Mi cuenta."

## Contexto

Con la feature 001, un usuario reserva un libro en una librería y lo recoge allí. En el mostrador, para encontrar la reserva, el administrador tiene que buscarla en la tabla de «Reservas» por nombre, libro o librería, y fiarse de que quien la pide es su dueño. Esta feature da a cada reserva un código de recogida que el cliente enseña como QR y que la tienda escanea para encontrar la reserva al instante.

Las notificaciones al cliente cuando su reserva está lista son una feature aparte (004), que enlazará con el QR de esta.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enseñar el QR de mi reserva (Priority: P1)

Un usuario con una reserva activa abre «Mis reservas» y pulsa «Mostrar QR» en esa reserva. Se abre un diálogo con un QR grande, el código en texto debajo y los datos de la reserva (libro, librería y precio), con el texto «Enséñalo en la tienda para recoger tu libro». En la librería enseña la pantalla del móvil.

**Why this priority**: Sin el código y su QR no hay nada que escanear. Además, por sí sola ya es útil: el administrador puede leer el código en voz alta o compararlo con el de la tabla.

**Independent Test**: Crear una reserva, abrir «Mis reservas», pulsar «Mostrar QR» y comprobar que el QR, leído con cualquier lector, da exactamente el código que se ve en texto.

**Acceptance Scenarios**:

1. **Given** un usuario que acaba de crear una reserva, **When** abre «Mis reservas», **Then** esa reserva tiene el botón «Mostrar QR».
2. **Given** una reserva «pendiente» o «lista para recoger», **When** el usuario pulsa «Mostrar QR», **Then** ve un diálogo con el QR, el código con el formato `BK-XXXX-XXXX`, el título del libro, la librería, el precio y el texto «Enséñalo en la tienda para recoger tu libro».
3. **Given** el diálogo del QR, **When** se lee el QR con un lector cualquiera, **Then** el contenido es solo el código, igual al que se muestra en texto, sin URL ni datos personales.
4. **Given** una reserva «recogida», «cancelada» o «caducada», **When** el usuario ve «Mis reservas», **Then** esa reserva no tiene el botón «Mostrar QR».
5. **Given** el diálogo del QR abierto, **When** el usuario pulsa «Cerrar» o la tecla Escape, **Then** el diálogo se cierra y el foco vuelve al botón «Mostrar QR».
6. **Given** un usuario que descarga sus datos desde «Mi cuenta», **When** revisa el archivo, **Then** cada reserva incluye su código de recogida.

---

### User Story 2 - Encontrar una reserva por su código en la tienda (Priority: P1)

En el mostrador, el administrador abre Administración → Reservas y pulsa «Escanear reserva». En el diálogo escribe o pega el código, o lo lee con una pistola lectora, y pulsa «Buscar». Aparecen el libro, el usuario, la librería, el precio y el estado de la reserva, con la acción que toque: «Marcar lista» si está pendiente o «Marcar recogida» si está lista. Al pulsarla, la reserva cambia de estado como desde la tabla.

**Why this priority**: Es el objetivo de la feature, entregar el libro sin buscar en la tabla. La búsqueda por código funciona sin cámara, así que no depende de la historia 3.

**Independent Test**: Con una reserva «lista para recoger», escribir su código en el diálogo, comprobar los datos que se muestran, pulsar «Marcar recogida» y ver que la reserva queda «recogida» en la tabla y en «Mis reservas» del usuario.

**Acceptance Scenarios**:

1. **Given** un administrador en Administración → Reservas, **When** pulsa «Escanear reserva», **Then** se abre un diálogo con un campo para el código y el botón «Buscar».
2. **Given** el diálogo, **When** escribe el código de una reserva «lista para recoger» y pulsa «Buscar» o Intro, **Then** ve el libro, el nombre y el correo del usuario, la librería, el precio, el estado y el botón «Marcar recogida».
3. **Given** el resultado de una reserva «lista para recoger», **When** pulsa «Marcar recogida», **Then** la reserva pasa a «recogida», se descuenta la unidad del stock, queda la entrada de auditoría habitual y el diálogo confirma el cambio y queda listo para otro código.
4. **Given** el resultado de una reserva «pendiente», **When** pulsa «Marcar lista», **Then** la reserva pasa a «lista para recoger», con su fecha límite, como desde la tabla.
5. **Given** el código de una reserva «recogida», «cancelada» o «caducada», **When** lo busca, **Then** ve los datos de la reserva y un aviso con su estado (y el motivo, si está cancelada), sin ningún botón de acción.
6. **Given** un código que no corresponde a ninguna reserva, **When** lo busca, **Then** ve el mensaje «No hay ninguna reserva con ese código» y puede escribir otro.
7. **Given** el código escrito en minúsculas, sin guiones o con espacios en los extremos, **When** lo busca, **Then** se encuentra la misma reserva que con el formato `BK-XXXX-XXXX`.
8. **Given** una pistola lectora USB que teclea el código y pulsa Intro, **When** el administrador lee un QR con el foco en el campo, **Then** se busca la reserva sin tocar el teclado.
9. **Given** un usuario registrado sin rol de administrador o un visitante, **When** intenta buscar una reserva por código, **Then** se le deniega el acceso como en el resto de la administración.

---

### User Story 3 - Escanear el QR con la cámara (Priority: P2)

En el mismo diálogo, el administrador usa la cámara del dispositivo (el móvil o la webcam del mostrador). Apunta al QR que enseña el cliente y, al leerlo, la reserva aparece como en la historia 2, sin escribir nada.

**Why this priority**: Es la forma más cómoda en un móvil o tableta, pero depende del permiso de cámara y del dispositivo. La historia 2 cubre el mismo resultado sin cámara.

**Independent Test**: En un móvil con cámara, abrir «Escanear reserva», dar permiso, apuntar al QR de una reserva y comprobar que aparece su resultado.

**Acceptance Scenarios**:

1. **Given** un dispositivo con cámara, **When** el administrador abre «Escanear reserva», **Then** el navegador pide permiso para la cámara y, si lo da, ve la imagen de la cámara en el diálogo.
2. **Given** la cámara activa, **When** apunta al QR de una reserva, **Then** se busca esa reserva y se muestra el resultado como en la historia 2, sin leer el mismo código dos veces seguidas.
3. **Given** un dispositivo sin cámara, un navegador que no la permite o un permiso denegado, **When** abre el diálogo, **Then** ve un aviso breve de que la cámara no está disponible y sigue pudiendo escribir el código.
4. **Given** un QR que no tiene el formato de un código de Bookia, **When** la cámara lo lee, **Then** ve el mensaje «Este QR no es de una reserva de Bookia» y la cámara sigue leyendo.
5. **Given** la cámara activa, **When** el administrador cierra el diálogo, **Then** la cámara se apaga.

---

### Edge Cases

- Dos administradores escanean la misma reserva a la vez y los dos pulsan «Marcar recogida»: solo uno lo consigue; el otro ve el mensaje de que la reserva ya cambió de estado, como pasa hoy en la tabla.
- La reserva caduca entre que se busca y se pulsa la acción: la acción se rechaza con el mensaje de que la reserva ya no está activa.
- El administrador cancela una reserva o la marca desde la tabla con el diálogo cerrado: el siguiente escaneo muestra el estado actualizado.
- Alguien prueba códigos al azar: la búsqueda solo está al alcance de administradores, tiene un límite de peticiones y, con el número de combinaciones posibles, acertar un código es improbable.
- La cuenta del dueño de la reserva se borró (feature 002): sus reservas activas ya se cancelaron; al buscar el código, el usuario aparece como «Cuenta eliminada» y la reserva como cancelada.
- El libro o la librería de la reserva se borraron: la reserva ya está cancelada y se muestran los datos copiados en ella (título y librería).
- Reservas creadas antes de esta feature: tienen código como las nuevas, también las cerradas.
- El usuario hace una captura del QR y la enseña días después de que la reserva caducara: se encuentra la reserva, pero se ve su estado «caducada» y no hay acción.
- El QR se enseña con el brillo bajo o en modo oscuro: el QR se dibuja siempre en negro sobre blanco, con margen, para que se lea en cualquier modo.

## Requirements *(mandatory)*

### Functional Requirements

**Código de recogida**

- **FR-001**: Cada reserva MUST tener un código de recogida que se asigna al crearla y no cambia nunca.
- **FR-002**: El código MUST tener el formato `BK-XXXX-XXXX`, con 8 caracteres de un alfabeto de letras mayúsculas y cifras sin los que se confunden al leerlos (0, O, 1, I y L).
- **FR-003**: El código MUST generarse al azar de forma impredecible: no puede deducirse de otros códigos, de la fecha ni de los datos de la reserva.
- **FR-004**: Dos reservas MUST NOT tener el mismo código, aunque se creen a la vez.
- **FR-005**: Las reservas que ya existen al empezar a usar esta feature MUST recibir un código con las mismas reglas.

**Ver el QR (usuario)**

- **FR-006**: En «Mis reservas», cada reserva «pendiente» o «lista para recoger» MUST tener un botón «Mostrar QR». Las reservas «recogida», «cancelada» y «caducada» MUST NOT tenerlo.
- **FR-007**: El botón MUST abrir un diálogo con el QR, el código en texto, el título del libro, la librería, el precio y el texto «Enséñalo en la tienda para recoger tu libro».
- **FR-008**: El QR MUST contener solo el código, sin URL ni ningún otro dato.
- **FR-009**: El QR MUST dibujarse en oscuro sobre fondo claro, con el margen que necesitan los lectores, también en modo oscuro, y con un tamaño que se lea bien en la pantalla de un móvil a 360 px de ancho.
- **FR-010**: Un usuario MUST ver solo los códigos de sus propias reservas. El código MUST NOT aparecer en ninguna página ni respuesta pública ni en las de otros usuarios.
- **FR-011**: El archivo de «Descargar mis datos» (feature 002) MUST incluir el código de cada reserva.

**Buscar por código (administrador)**

- **FR-012**: En Administración → Reservas MUST haber un botón «Escanear reserva» que abra un diálogo de búsqueda por código.
- **FR-013**: El diálogo MUST tener un campo para escribir o pegar el código y un botón «Buscar». Intro en el campo MUST buscar, para que funcionen las pistolas lectoras que teclean el código.
- **FR-014**: La búsqueda MUST aceptar el código en mayúsculas o minúsculas, con o sin guiones y con espacios en los extremos.
- **FR-015**: Si el código no tiene el formato válido, MUST mostrarse un mensaje sin consultar el sistema. Si no corresponde a ninguna reserva, MUST mostrarse «No hay ninguna reserva con ese código».
- **FR-016**: Al encontrar la reserva, MUST mostrarse el libro, el nombre y el correo del usuario (o «Cuenta eliminada»), la librería, el precio, el estado, la fecha de creación y, si la hay, la fecha límite de recogida.
- **FR-017**: Según el estado, MUST ofrecerse una sola acción: «Marcar lista» si está «pendiente» y «Marcar recogida» si está «lista para recoger». Si está «recogida», «cancelada» o «caducada», MUST mostrarse un aviso con el estado (y el motivo de cancelación, si lo hay) y ninguna acción.
- **FR-018**: Las acciones del diálogo MUST seguir las mismas reglas, efectos (stock, plazos) y auditoría que las de la tabla de reservas de la feature 001. Esta feature MUST NOT cambiar las transiciones de estado.
- **FR-019**: Tras una acción, el diálogo MUST confirmar el cambio, dejar el campo vacío y con el foco, listo para el siguiente código, y la tabla de reservas MUST mostrar el nuevo estado al cerrar el diálogo.
- **FR-020**: Solo los administradores MUST poder buscar reservas por código.
- **FR-021**: La búsqueda por código MUST tener un límite de peticiones por conexión que impida probar códigos de forma masiva.

**Cámara (administrador)**

- **FR-022**: Si el dispositivo y el navegador lo permiten, el diálogo MUST ofrecer la lectura del QR con la cámara, que pide permiso al usuario.
- **FR-023**: Al leer un QR con un código válido, MUST buscarse la reserva igual que al escribirlo. Un mismo código leído varias veces seguidas MUST buscarse una sola vez.
- **FR-024**: Si el QR leído no tiene el formato de un código de Bookia, MUST mostrarse «Este QR no es de una reserva de Bookia» y la cámara MUST seguir leyendo.
- **FR-025**: Si no hay cámara, el navegador no la admite o se deniega el permiso, MUST mostrarse un aviso breve y el campo de texto MUST seguir funcionando.
- **FR-026**: La cámara MUST apagarse al cerrar el diálogo o al salir de la página.

**General**

- **FR-027**: Los textos MUST estar en español, y los diálogos MUST ser accesibles con teclado y lector de pantalla y usables a 360 px de ancho y en modo oscuro, como el resto de Bookia.
- **FR-028**: La página de privacidad MUST mencionar el código de recogida como dato de la reserva y, si se usa la cámara, que las imágenes se procesan en el propio dispositivo y no se envían ni se guardan.

### Key Entities *(include if feature involves data)*

- **Reserva**: la de la feature 001. Añade el código de recogida: único, aleatorio, asignado al crear la reserva y que no cambia. No es un dato personal: no identifica a nadie sin acceso a la administración.
- **Código de recogida**: `BK-` seguido de dos grupos de 4 caracteres de un alfabeto sin caracteres ambiguos. Se muestra en texto y como QR.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el mostrador, desde que el cliente enseña el QR hasta que la reserva queda «recogida», pasan menos de 15 segundos con la cámara o con una pistola lectora.
- **SC-002**: Escribiendo el código a mano, el administrador encuentra la reserva en menos de 30 segundos.
- **SC-003**: El 100 % de las reservas, nuevas y antiguas, tiene un código distinto de todas las demás.
- **SC-004**: El QR de «Mis reservas» se lee al primer intento con la cámara de un móvil corriente, con la pantalla del cliente en modo claro o en modo oscuro.
- **SC-005**: Ninguna página ni respuesta que no sea la de la propia reserva del usuario o la de un administrador contiene un código de recogida.
- **SC-006**: Ninguna petición de alguien que no sea administrador permite saber si un código existe: el 100 % recibe la misma denegación de acceso, exista o no el código.

## Assumptions

- Bookia tiene un único rol de administrador, que gestiona todas las librerías; no hay personal por tienda. Por eso cualquier administrador puede buscar cualquier código, igual que hoy ve todas las reservas.
- El código no sustituye a ninguna comprobación: la librería sigue cobrando en el mostrador al entregar el libro (feature 001, FR-022h). Quien tiene el código puede recoger la reserva, como quien enseña un justificante; la tienda puede pedir además el nombre de la cuenta, que aparece en el resultado.
- Las imágenes de la cámara se procesan en el navegador del administrador y no se envían al servidor; solo se envía el código leído.
- Cancelar una reserva sigue haciéndose desde la tabla; el diálogo solo ofrece las acciones de avance («Marcar lista» y «Marcar recogida»), que son las del mostrador.
- Consultar una reserva por código no se audita, como no se audita hoy listar reservas; los cambios de estado se siguen auditando como en la feature 001.
- La feature 004 (notificaciones en la web) enlazará el aviso de «tu libro está listo» con el QR de esta feature; aquí no se envía ningún aviso.
- Se reutilizan la sesión, los roles, el límite de peticiones, la auditoría, las transiciones de reservas y la descarga de datos de las features 001 y 002.
