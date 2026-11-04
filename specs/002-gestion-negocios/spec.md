# Feature Specification: Gestión de negocios

**Feature Branch**: `002-gestion-negocios` (no se creó rama; el trabajo continúa en `main`)

**Created**: 2026-11-02

**Status**: Draft

**Input**: User description: "Gestión de negocios del Marketplace Multivendedor: registrar un negocio y asociarlo a su responsable (HU-05), actualizar su información y registrar su ubicación sin poder modificar otro negocio (HU-06), activarlo o desactivarlo temporalmente (HU-07) y consultar su información pública (HU-08). Cubre RF-06 a RF-10."

**Trazabilidad**: RF-06, RF-07, RF-08, RF-09, RF-10 · RF-04, RF-05 (control de acceso, ya implementado en la funcionalidad 001) · RNF-10, RNF-11, RNF-13 · DA-03 · ADR-001, ADR-002, ADR-006 · HU-05, HU-06, HU-07, HU-08 · Módulo: Negocios

| RF | Requisito | HU | Historia de esta especificación |
|----|-----------|----|--------------------------------|
| RF-06 | Registrar un negocio | HU-05 | User Story 1 |
| RF-07 | Actualizar la información del negocio | HU-06 | User Story 3 |
| RF-08 | Registrar la ubicación del negocio | HU-06, HU-08 | User Story 3, User Story 2 |
| RF-09 | Activar o desactivar temporalmente un negocio | HU-07 | User Story 4 |
| RF-10 | Consultar la información pública de un negocio | HU-07, HU-08 | User Story 2, User Story 4 |

## Clarifications

### Session 2026-11-02

- Q: ¿Cuántos negocios puede tener asociados un usuario Negocio/Vendedor? → A: Uno solo; un segundo registro se rechaza.
- Q: ¿Qué es la "ubicación" del negocio? → A: Una dirección en texto (opcional); sin coordenadas ni validación geográfica.
- Q: ¿Qué ve un Cliente al consultar un negocio desactivado? → A: Su información pública con el estado "desactivado"; la restricción de compra corresponde a catálogo y pedidos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar un negocio (Priority: P1) — HU-05

Un usuario con rol Negocio/Vendedor registra su negocio en la plataforma para poder ofrecer sus productos a los clientes. El negocio queda asociado al usuario que lo registró.

**Why this priority**: sin negocios registrados no existen productos, inventario, pedidos ni entregas; es la base de todos los módulos posteriores (Productos, Inventario, Pedidos).

**Independent Test**: iniciar sesión con un usuario Negocio/Vendedor, registrar un negocio con datos válidos y comprobar que existe, que pertenece a ese usuario y que otro usuario no lo gestiona como suyo.

**Acceptance Scenarios**:

1. **Given** un usuario con sesión iniciada y rol Negocio/Vendedor, **When** registra su negocio con los datos obligatorios válidos, **Then** el sistema crea el negocio y lo asocia a ese usuario (RF-06, HU-05 CA-01 y CA-02).
2. **Given** un negocio recién registrado, **When** su responsable consulta la información del negocio, **Then** ve los datos registrados y su estado (RF-06, RF-10).
3. **Given** un usuario con sesión iniciada y rol Negocio/Vendedor, **When** intenta registrar un negocio con datos obligatorios faltantes o inválidos, **Then** el sistema no crea el negocio e indica qué debe corregirse.
4. **Given** un usuario sin sesión iniciada, o con un rol distinto de Negocio/Vendedor, **When** intenta registrar un negocio, **Then** el sistema lo rechaza (RF-05, RNF-10, RNF-11).
5. **Given** un usuario Negocio/Vendedor que ya tiene un negocio asociado, **When** intenta registrar otro negocio, **Then** el sistema lo rechaza indicando que ya tiene un negocio, y el negocio existente no cambia (FR-004).

---

### User Story 2 - Consultar la información pública de un negocio (Priority: P1) — HU-08

Un Cliente consulta la información pública de un negocio, incluida su ubicación cuando esté registrada, para decidir si desea comprar en él.

**Why this priority**: es el valor que el negocio ofrece al Cliente en esta funcionalidad y el único modo de comprobar de punta a punta que lo registrado es visible; los módulos de catálogo y compra dependerán de ello.

**Independent Test**: con un negocio registrado (con y sin ubicación), iniciar sesión como Cliente, consultar el negocio y comprobar qué datos se muestran y que no se expone nada interno ni de otros negocios.

**Acceptance Scenarios**:

1. **Given** un negocio registrado, **When** un Cliente con sesión iniciada consulta su información pública, **Then** ve nombre, descripción, categoría, horario de atención, información de contacto y estado del negocio (RF-10, HU-08 CA-01).
2. **Given** un negocio con ubicación registrada, **When** un Cliente consulta su información pública, **Then** la información incluye la ubicación (RF-08, RF-10, HU-08 CA-02).
3. **Given** un negocio sin ubicación registrada, **When** un Cliente consulta su información pública, **Then** la consulta se completa y el negocio se muestra sin ubicación, sin error.
4. **Given** un identificador de negocio que no existe, **When** un Cliente lo consulta, **Then** el sistema responde que el negocio no existe.
5. **Given** un negocio temporalmente desactivado, **When** un Cliente consulta su información pública, **Then** el sistema muestra su información pública con el estado "desactivado" (FR-012, HU-07 CA-02).
6. **Given** una persona sin sesión iniciada, **When** intenta consultar un negocio, **Then** el sistema lo rechaza (RNF-10).
7. **Given** un usuario Negocio/Vendedor con su propio negocio, **When** consulta la información pública de otro negocio, **Then** la ve igual que un Cliente; la consulta es de solo lectura y no le permite modificarlo (RF-10, FR-010, FR-013).

---

### User Story 3 - Actualizar la información y la ubicación del negocio (Priority: P2) — HU-06

El responsable de un negocio mantiene actualizada su información comercial y registra su ubicación, para que los clientes dispongan de datos correctos. Solo puede modificar su propio negocio.

**Why this priority**: mejora la calidad de los datos y habilita la ubicación visible para el Cliente, pero el negocio ya es utilizable tras la Historia 1.

**Independent Test**: con dos negocios de dos responsables distintos, el responsable del negocio A actualiza su información y registra su ubicación (se refleja en la consulta pública); al intentar lo mismo sobre el negocio B, el sistema lo rechaza y B no cambia.

**Acceptance Scenarios**:

1. **Given** el responsable de un negocio con sesión iniciada, **When** actualiza su información con datos válidos, **Then** los cambios quedan guardados y se muestran en consultas posteriores (RF-07, HU-06 CA-01).
2. **Given** el responsable de un negocio sin ubicación, **When** registra su ubicación con datos válidos, **Then** la ubicación queda guardada y aparece en la consulta pública (RF-08, HU-06 CA-02).
3. **Given** el responsable de un negocio con ubicación, **When** la modifica, **Then** la consulta pública muestra la ubicación nueva (RF-08).
4. **Given** el responsable del negocio A, **When** intenta actualizar la información o la ubicación del negocio B, **Then** el sistema lo rechaza y el negocio B permanece sin cambios (RF-05, RNF-13, HU-06 CA-03).
5. **Given** un usuario con rol distinto de Negocio/Vendedor (incluido un Cliente), **When** intenta actualizar un negocio, **Then** el sistema lo rechaza (RF-05, RNF-11).
6. **Given** el responsable de un negocio, **When** envía datos inválidos (por ejemplo, un nombre vacío), **Then** el sistema rechaza el cambio, indica qué debe corregirse y el negocio no se altera.
7. **Given** el responsable de un negocio, **When** intenta registrar una ubicación con un formato no válido, **Then** el sistema la rechaza, indica qué debe corregirse y la ubicación anterior se conserva (FR-007).

---

### User Story 4 - Activar o desactivar temporalmente el negocio (Priority: P2) — HU-07

El responsable de un negocio lo activa o lo desactiva temporalmente para controlar cuándo está disponible para los clientes.

**Why this priority**: da control operativo al negocio (por ejemplo, vacaciones o falta de stock general), pero no es necesario para que el negocio exista ni para consultarlo.

**Independent Test**: el responsable desactiva su negocio y comprueba que el estado cambia y es visible en su información; lo reactiva y comprueba que vuelve a estar activo; otro responsable no puede cambiar el estado de ese negocio.

**Acceptance Scenarios**:

1. **Given** un negocio activo, **When** su responsable lo desactiva, **Then** el estado pasa a desactivado y así se muestra en su información (RF-09, HU-07 CA-01 y CA-02).
2. **Given** un negocio desactivado, **When** su responsable lo activa, **Then** el estado pasa a activo y así se muestra en su información (RF-09, HU-07 CA-01 y CA-02).
3. **Given** un negocio ya activo, **When** su responsable solicita activarlo, **Then** el negocio permanece activo y el sistema responde sin error.
4. **Given** el responsable del negocio A, **When** intenta cambiar el estado del negocio B, **Then** el sistema lo rechaza y B conserva su estado (RF-05, RNF-13).
5. **Given** un negocio desactivado, **When** su responsable actualiza su información o su ubicación, **Then** los cambios se guardan y el estado sigue siendo desactivado.
6. **Given** un usuario sin sesión o con un rol distinto de Negocio/Vendedor, **When** intenta cambiar el estado de un negocio, **Then** el sistema lo rechaza (RF-05, RNF-10, RNF-11).

---

### Edge Cases

- Registro con nombre vacío o con campos que exceden el largo permitido: el sistema no crea el negocio e indica qué corregir.
- Dos negocios con el mismo nombre: se permiten (el nombre no es único), pues cada negocio se identifica por su identificador.
- Un usuario Negocio/Vendedor que aún no tiene negocio intenta actualizarlo, cambiar su estado o registrar ubicación: el sistema lo rechaza porque no hay un negocio propio sobre el que operar.
- Un usuario cuyo rol cambió a otro distinto de Negocio/Vendedor mientras tiene negocio asociado: pierde de inmediato la posibilidad de gestionarlo (el rol rige desde la siguiente solicitud); el negocio conserva su asociación y estado.
- Un usuario intenta registrar un segundo negocio: se rechaza y el primero no cambia.
- Intento de modificar un negocio ajeno: se rechaza siempre y queda registrado como evento de seguridad.
- Actualizar, registrar la ubicación o cambiar el estado de un negocio que no existe: el sistema lo rechaza como acceso no permitido, igual que con un negocio ajeno, sin revelar si el negocio existe.
- Dos solicitudes simultáneas de actualización del mismo negocio: ambas terminan sin dejar el negocio con datos corruptos; si modifican campos distintos se conservan ambos cambios, y si modifican el mismo campo prevalece el último guardado.
- Consulta de la información pública: nunca expone datos de otros negocios ni datos internos del usuario responsable (credenciales, correo de acceso, rol).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST permitir a un usuario autenticado con rol Negocio/Vendedor registrar un negocio con sus datos básicos (RF-06, HU-05).
- **FR-002**: El nombre del negocio MUST ser obligatorio y tener entre 1 y 120 caracteres; la descripción (hasta 1000 caracteres), la categoría (hasta 80), el horario de atención (hasta 200) y la información de contacto (hasta 200) MUST ser opcionales. Un dato opcional enviado vacío equivale a no tenerlo. El sistema MUST rechazar el registro o la actualización cuando un dato obligatorio falte o cualquier dato no cumpla las reglas de formato y longitud, indicando qué debe corregirse (RF-06, RF-07).
- **FR-003**: El negocio registrado MUST quedar asociado al usuario que lo registró y esa asociación MUST determinar quién puede gestionarlo (RF-06, RF-04, HU-05 CA-02).
- **FR-004**: Un usuario MUST tener como máximo un negocio asociado. El sistema MUST rechazar el registro de un segundo negocio por el mismo usuario (RF-06, HU-05).
- **FR-005**: Todo negocio MUST tener un estado, con exactamente uno de dos valores: activo o desactivado. Un negocio recién registrado MUST quedar activo (RF-09).
- **FR-006**: El sistema MUST permitir al responsable de un negocio actualizar su nombre, descripción, categoría, horario de atención e información de contacto (RF-07, HU-06 CA-01). Solo se modifican los campos enviados; un campo opcional enviado vacío queda sin dato, y el nombre no puede quedar vacío.
- **FR-007**: El sistema MUST permitir al responsable de un negocio registrar y modificar la ubicación de su negocio, expresada como una dirección en texto (calle, referencia, ciudad u otros datos de dirección) de hasta 300 caracteres; la ubicación es opcional, enviarla vacía la elimina y MUST rechazarse si el texto excede el máximo (RF-08, HU-06 CA-02).
- **FR-008**: El sistema MUST permitir al responsable de un negocio activarlo o desactivarlo temporalmente; solicitar el estado que ya tiene MUST completarse sin error ni cambios (RF-09, HU-07 CA-01).
- **FR-009**: El estado del negocio MUST formar parte de la información consultable del negocio (RF-09, RF-10, HU-07 CA-02).
- **FR-010**: El sistema MUST permitir a cualquier usuario autenticado, sea cual sea su rol (en particular a un Cliente, y también a un Negocio/Vendedor respecto del negocio de otro), consultar la información pública de un negocio: nombre, descripción, categoría, horario de atención, información de contacto, estado y, cuando esté registrada, su ubicación (RF-10, RF-08, HU-08 CA-01 y CA-02).
- **FR-011**: La información pública MUST NOT incluir datos internos o de otros negocios, ni datos del usuario responsable como credenciales, correo de acceso o rol (FR-012 de la funcionalidad 001).
- **FR-012**: Un negocio desactivado MUST seguir siendo consultable por los Clientes, mostrando su estado "desactivado". La desactivación no oculta la información; la restricción de compra sobre negocios desactivados corresponde a los módulos de catálogo y pedidos (RF-09, RF-10, HU-07 CA-02).
- **FR-013**: El sistema MUST impedir que el responsable de un negocio modifique, registre la ubicación de, active o desactive otro negocio; la verificación MUST ocurrir en los casos de uso usando la política de acceso reutilizable de la funcionalidad 001. Pedir esas operaciones sobre un negocio que no existe MUST rechazarse igual que sobre un negocio ajeno, sin revelar si existe (RF-05, RNF-13, FR-010 y SC-003 de la funcionalidad 001, HU-06 CA-03).
- **FR-014**: El sistema MUST rechazar toda operación de gestión de negocio (registrar, actualizar, registrar ubicación, cambiar estado) solicitada sin sesión válida, indicando que se requiere iniciar sesión, o solicitada por un usuario cuyo rol no sea Negocio/Vendedor, indicando que no tiene permiso. El rechazo MUST ser uniforme sin importar cómo se invoque la operación (RF-05, RNF-10, RNF-11, FR-009 de la funcionalidad 001).
- **FR-015**: Cada rechazo por falta de sesión, de rol o de pertenencia en estas operaciones MUST generar un evento de seguridad con el usuario responsable cuando exista, la operación y el motivo, y la fecha y hora (criterio general de trazabilidad, RF-97 a RF-99 como referencia; FR-013 de la funcionalidad 001).
- **FR-016**: Un cambio de rol del responsable MUST aplicarse en su siguiente solicitud: quien deja de ser Negocio/Vendedor MUST dejar de poder gestionar su negocio, sin que el negocio pierda su información ni su estado (RF-04, FR-014 de la funcionalidad 001).

### Key Entities

- **Negocio**: unidad comercial registrada en la plataforma. Tiene un identificador, un nombre obligatorio, descripción, categoría, horario de atención e información de contacto opcionales, un estado (activo o desactivado), una ubicación opcional y un usuario responsable asociado.
- **Ubicación**: dato opcional del negocio: una dirección en texto que indica dónde se encuentra.
- **Estado del negocio**: activo o desactivado temporalmente. Lo cambia únicamente el responsable en esta funcionalidad; el cambio de estado por parte del Administrador (RF-91) queda fuera de alcance.
- **Responsable del negocio**: usuario con rol Negocio/Vendedor asociado al negocio; es el único que puede gestionarlo. Su identidad pertenece al módulo Usuarios y autenticación y no forma parte de la información pública.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un responsable registra su negocio con los datos básicos en menos de 3 minutos.
- **SC-002**: El 100 % de las operaciones de actualización, registro de ubicación y cambio de estado solicitadas por un usuario sobre un negocio que no es suyo son rechazadas, verificado con pruebas con datos reales de al menos dos negocios distintos y con cada rol.
- **SC-003**: El 100 % de las operaciones de gestión solicitadas sin sesión válida o por un rol distinto de Negocio/Vendedor son rechazadas.
- **SC-004**: Tras actualizar la información, la ubicación o el estado de un negocio, el 100 % de las consultas posteriores muestran el valor nuevo.
- **SC-005**: Un Cliente obtiene la información pública de un negocio, con su ubicación cuando existe, en menos de 1 minuto desde que inicia la consulta, y el 100 % de las respuestas excluye datos internos del responsable.
- **SC-006**: El 100 % de los criterios de aceptación de HU-05, HU-06, HU-07 y HU-08 están cubiertos por pruebas que pasan.

## Assumptions

- Esta funcionalidad corresponde al módulo "Negocios" del Monolito Modular y respeta Clean Architecture (ADR-001, ADR-002): rol y pertenencia se verifican en los casos de uso, usando el contrato público del módulo Usuarios y autenticación (política de acceso, rol del actor y la asociación usuario–negocio).
- Quien registra un negocio ya es un usuario con rol Negocio/Vendedor: según la funcionalidad 001, el registro público crea Clientes y solo un Administrador asigna ese rol (RF-93). El flujo para convertirse en Negocio/Vendedor no es parte de esta funcionalidad.
- Registrar un negocio no requiere aprobación previa: el negocio queda activo al crearse. La revisión o el cambio de estado por el Administrador (RF-90, RF-91) pertenece al módulo de Administración y queda fuera de alcance.
- La información que RF-06 a RF-10 permiten incluir (nombre, descripción, categoría, ubicación, horario de atención, información de contacto, estado) es toda pública y no existen campos privados del negocio en esta funcionalidad. El nombre es el único dato obligatorio.
- La categoría y el horario de atención se tratan como texto libre; la documentación no define un catálogo de categorías ni una estructura de horarios. El nombre del negocio no es único.
- La consulta de información pública requiere sesión iniciada (RNF-10, funcionalidad 001) y está disponible para cualquier usuario autenticado, en particular para el Cliente. Una consulta pública para visitantes sin sesión no está respaldada por la documentación y queda fuera de alcance.
- Con un solo negocio por usuario (FR-004), la política de acceso conserva su valor único de "negocio del actor". Esta funcionalidad consulta un negocio puntual por su identificador; el listado, la búsqueda y el catálogo de negocios (módulo Productos y catálogo) quedan fuera de alcance.
- La asociación entre el usuario y su negocio reemplaza el valor de "negocio del actor" que la política de acceso ya prevé (funcionalidad 001, FR-010); el aislamiento con datos reales de negocios, que 001 delegó a este módulo, se verifica aquí.
- Fuera de alcance: gestión de productos, inventario, pedidos y entregas del negocio, consulta y administración de negocios por el Administrador (RF-90, RF-91), eliminación o baja definitiva de negocios, y cualquier requisito no listado en RF-06 a RF-10.
- SC-001 y SC-005 miden tiempos de uso por parte de personas; como esta funcionalidad no incluye interfaz de usuario, se comprueban manualmente en la validación final (T046) y no mediante pruebas automáticas.
- Se aplica la protección de comunicaciones exigida por RNF-12 y los mensajes de error deben ser claros (consistente con la funcionalidad 001).
