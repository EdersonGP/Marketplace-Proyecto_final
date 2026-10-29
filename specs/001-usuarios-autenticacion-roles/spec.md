# Feature Specification: Usuarios, autenticación y control de acceso por roles

**Feature Branch**: `001-usuarios-autenticacion-roles` (no se creó rama; el trabajo continúa en `main`)

**Created**: 2026-10-29

**Status**: Draft

**Input**: User description: "Registro, inicio de sesión, perfil y control de acceso por roles del Marketplace (RF-01 a RF-05, ADR-006)"

**Trazabilidad**: RF-01, RF-02, RF-03, RF-04, RF-05 · RNF-10, RNF-11 · DA-03 · ADR-006, ADR-009 · HU-01, HU-02, HU-03, HU-04 · Módulo: Usuarios y autenticación

## Clarifications

### Session 2026-10-29

- Q: ¿Cuál es el identificador de acceso del usuario? → A: Correo electrónico, único por usuario.
- Q: ¿Cuándo vence una sesión? → A: Por inactividad (valor definido en el plan); se renueva con el uso.
- Q: ¿Qué ocurre tras intentos fallidos de inicio de sesión? → A: Bloqueo temporal automático (número y duración definidos en el plan).
- Q: ¿Qué restricciones aplican al cambio de rol de Administradores? → A: Nadie puede quitar el rol Administrador al último Administrador, y un Administrador no puede cambiar su propio rol.
- Q (análisis de consistencia): ¿Qué ocurre si un usuario inicia sesión teniendo ya una sesión activa? → A: Cada inicio de sesión crea una sesión nueva e independiente; cerrar una no cierra las demás.
- Q (análisis de consistencia): ¿Cómo se trata un registro que intenta indicar un rol? → A: Se rechaza el registro con un error de datos inválidos; el rol nunca proviene del registro público.
- Q (análisis de consistencia): ¿Cómo se verifica el aislamiento entre negocios en esta funcionalidad, que no incluye recursos de negocio? → A: A nivel de la política de acceso reutilizable; la verificación con datos reales de negocios corresponde al módulo Negocios.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrarse e iniciar y cerrar sesión (Priority: P1)

Una persona nueva se registra en el Marketplace, inicia sesión para acceder a las funcionalidades protegidas y cierra sesión cuando termina. Cubre HU-01 y HU-02.

**Why this priority**: sin usuarios identificados no puede operar ningún otro módulo (negocios, carrito, pedidos, entregas, administración). Es la base de la seguridad (DA-03, prioridad muy alta).

**Independent Test**: registrar un usuario nuevo, iniciar sesión con él, comprobar que accede a una funcionalidad protegida, cerrar sesión y comprobar que ya no accede.

**Acceptance Scenarios**:

1. **Given** una persona que no está registrada, **When** completa el registro con datos válidos, **Then** el sistema crea su usuario con el rol Cliente y puede iniciar sesión (RF-01, FR-014).
2. **Given** un usuario registrado, **When** inicia sesión con credenciales correctas, **Then** accede a la plataforma con su identidad validada (RF-02).
3. **Given** un usuario con sesión iniciada, **When** cierra sesión, **Then** deja de tener acceso a las funcionalidades protegidas hasta iniciar sesión nuevamente (RF-02).
4. **Given** una persona sin sesión iniciada, **When** intenta usar una funcionalidad protegida, **Then** el sistema rechaza la solicitud (RF-05, RNF-10).
5. **Given** un usuario registrado, **When** inicia sesión con credenciales incorrectas, **Then** el sistema rechaza el acceso sin revelar cuál dato es incorrecto.

---

### User Story 2 - Acceder únicamente a lo que corresponde al rol (Priority: P1)

Cada usuario tiene un rol (Cliente, Negocio/Vendedor, Repartidor o Administrador) y el sistema permite o rechaza cada operación según ese rol y según la pertenencia del recurso. Cubre HU-04.

**Why this priority**: el control de acceso por rol es un requisito de seguridad que todos los módulos posteriores deben aplicar; debe existir antes de construirlos. Comparte prioridad con la Historia 1 porque ninguna es útil sin la otra.

**Independent Test**: con un usuario de cada rol, intentar una operación permitida y una no permitida para ese rol, y comprobar que la primera se ejecuta y la segunda se rechaza.

**Acceptance Scenarios**:

1. **Given** un usuario registrado, **When** se consulta su rol, **Then** tiene exactamente uno de los cuatro roles definidos (RF-04).
2. **Given** un usuario autenticado cuyo rol admite una funcionalidad, **When** la solicita, **Then** el sistema la permite (RF-05).
3. **Given** un usuario autenticado cuyo rol no admite una funcionalidad, **When** la solicita, **Then** el sistema la rechaza (RF-05, RNF-11).
4. **Given** un actor con rol Negocio/Vendedor asociado al negocio X, **When** la política de acceso evalúa una operación sobre un recurso del negocio Y, **Then** la política la rechaza (ADR-006, RNF-13). Esta funcionalidad verifica la regla en la política; su aplicación a recursos reales de negocio se verifica en el módulo Negocios.
5. **Given** un usuario sin rol de Administrador, **When** intenta acceder a una función de administración, **Then** el sistema lo rechaza (RF-96).
6. **Given** que una operación se invoca por cualquier vía de acceso, **When** no se cumplen las condiciones de autenticación, rol o pertenencia, **Then** el resultado es el mismo rechazo.

---

### User Story 3 - Gestionar el perfil (Priority: P2)

Un usuario consulta y modifica la información básica de su perfil para mantener sus datos actualizados. Cubre HU-03.

**Why this priority**: aporta valor al usuario pero no bloquea a los demás módulos; puede entregarse después de las Historias 1 y 2.

**Independent Test**: iniciar sesión, consultar el perfil, modificar un dato básico y comprobar que la consulta posterior muestra el dato actualizado, y que la política de acceso no permite ver ni cambiar el perfil de otro usuario.

**Acceptance Scenarios**:

1. **Given** un usuario con sesión iniciada, **When** consulta su perfil, **Then** ve su información básica (RF-03).
2. **Given** un usuario con sesión iniciada, **When** modifica su información básica con datos válidos, **Then** el cambio queda guardado y se muestra en consultas posteriores (RF-03).
3. **Given** un usuario con sesión iniciada, **When** la política de acceso evalúa una consulta o modificación del perfil de otro usuario, **Then** la rechaza. Además, las operaciones de perfil disponibles actúan únicamente sobre el perfil del usuario de la sesión.
4. **Given** un usuario con sesión iniciada, **When** envía datos de perfil inválidos, **Then** el sistema rechaza el cambio e indica qué debe corregirse, sin alterar el perfil.

---

### Edge Cases

- Registro con un correo electrónico que ya pertenece a otro usuario: el sistema lo rechaza e informa al usuario.
- Registro con datos obligatorios faltantes o inválidos: el sistema no crea el usuario e indica qué debe corregirse.
- Inicio de sesión de un usuario que ya tiene sesión iniciada: el sistema crea una sesión nueva e independiente; las sesiones anteriores siguen vigentes hasta cerrarse o vencer, y no se duplica la identidad del usuario.
- Uso de una sesión ya cerrada o vencida por inactividad: el sistema rechaza la solicitud y exige iniciar sesión.
- Intentos repetidos de inicio de sesión con credenciales incorrectas: el sistema aplica el bloqueo temporal (FR-003c) y no revela si el usuario existe.
- Cambio de rol de un usuario con sesión activa: el nuevo rol se aplica en las solicitudes siguientes.
- Un Administrador intenta cambiar su propio rol: el sistema lo rechaza (FR-014b).
- Solicitud a una funcionalidad protegida sin sesión, con rol incorrecto o sobre un recurso ajeno: siempre se rechaza.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST permitir registrar nuevos usuarios con los datos básicos necesarios (RF-01).
- **FR-002**: El identificador de acceso de cada usuario MUST ser su correo electrónico y MUST ser único. El sistema MUST rechazar un registro cuyo correo ya exista, no tenga un formato válido o cuyos datos obligatorios falten o sean inválidos.
- **FR-003**: El sistema MUST permitir a un usuario registrado iniciar y cerrar sesión (RF-02).
- **FR-003b**: Una sesión MUST vencer tras un periodo de inactividad y MUST renovarse con la actividad del usuario. Al vencer, el sistema MUST exigir iniciar sesión nuevamente. El valor del periodo se define en el plan.
- **FR-003c**: Tras varios intentos fallidos consecutivos de inicio de sesión para un mismo correo, el sistema MUST bloquear temporalmente nuevos intentos para ese correo y MUST desbloquearlo automáticamente al terminar el periodo. Durante el bloqueo MUST rechazar también las credenciales correctas, y la respuesta MUST ser indistinguible para correos registrados y no registrados. El número de intentos y la duración se definen en el plan.
- **FR-004**: El sistema MUST verificar la identidad del usuario antes de permitir el acceso a cualquier funcionalidad protegida (RNF-10, ADR-006).
- **FR-005**: El sistema MUST permitir a un usuario consultar y modificar la información básica de su propio perfil (RF-03).
- **FR-006**: El sistema MUST impedir que un usuario consulte o modifique el perfil de otro usuario. La consulta y gestión de usuarios por parte del Administrador (RF-92) queda fuera del alcance de esta funcionalidad.
- **FR-007**: Cada usuario MUST tener asignado exactamente uno de los roles: Cliente, Negocio/Vendedor, Repartidor o Administrador (RF-04). No existen otros roles.
- **FR-008**: El sistema MUST permitir una operación solo si el rol del usuario la admite y, cuando corresponda, el recurso le pertenece o está dentro de su alcance (RF-05, RNF-11, ADR-006).
- **FR-009**: El sistema MUST rechazar toda solicitud que no cumpla las condiciones de autenticación, rol o pertenencia, de forma uniforme sin importar cómo se invoque la operación (ADR-006).
- **FR-010**: La política de acceso MUST rechazar que un actor asociado a un negocio acceda o modifique información perteneciente a otro negocio (RNF-13). En esta funcionalidad la regla se garantiza y verifica en la política reutilizable; los módulos que gestionen recursos de negocio MUST aplicarla y verificarla con sus propios datos.
- **FR-011**: El sistema MUST impedir que usuarios sin rol de Administrador accedan a las funciones de administración (RF-96).
- **FR-012**: El sistema MUST proteger las credenciales de los usuarios frente a accesos no autorizados y MUST NOT mostrarlas ni devolverlas en ninguna consulta.
- **FR-013**: El sistema MUST dejar registro de los eventos de seguridad relevantes de esta funcionalidad (registro de usuarios, inicios y cierres de sesión, intentos de acceso rechazados por falta de sesión, de rol o de pertenencia, además de los fallidos de inicio de sesión, bloqueos temporales por intentos fallidos, cambios de rol, actualizaciones de perfil) con el usuario responsable y la fecha y hora, cuando corresponda (RF-97 a RF-99 como criterio general de trazabilidad).
- **FR-014**: Todo usuario que se registra por cuenta propia MUST recibir el rol Cliente; el registro público MUST NOT permitir elegir otro rol y MUST rechazar como datos inválidos todo registro que intente indicar un rol. Los roles Negocio/Vendedor, Repartidor y Administrador solo MUST asignarlos o modificarlos un usuario con rol Administrador (RF-93).
- **FR-014b**: El sistema MUST impedir que un Administrador cambie su propio rol. Consecuentemente, el sistema MUST impedir quitar el rol Administrador al último Administrador existente, de modo que siempre haya al menos uno.
- **FR-015**: El sistema MUST contar con un mecanismo inicial para disponer del primer usuario Administrador sin depender del registro público.

### Key Entities

- **Usuario**: persona registrada en la plataforma. Tiene una identidad verificable (correo electrónico único como identificador de acceso y credencial protegida), información básica de perfil y exactamente un rol.
- **Rol**: Cliente, Negocio/Vendedor, Repartidor o Administrador. Determina las funcionalidades que el usuario puede usar.
- **Perfil**: información básica del usuario (nombre y teléfono opcional) que él mismo puede consultar y modificar. Forma parte del Usuario; el correo y el rol no son editables desde el perfil.
- **Intento de acceso**: contador de fallos consecutivos de inicio de sesión por correo y su bloqueo temporal, aunque el correo no exista.
- **Sesión**: periodo durante el cual un usuario tiene su identidad validada, desde el inicio de sesión hasta el cierre o el vencimiento por inactividad.
- **Evento de seguridad**: registro de una operación relevante (registro, inicio o cierre de sesión, rechazo, bloqueo temporal, cambio de rol, actualización de perfil), con usuario cuando existe y fecha y hora.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Una persona nueva completa el registro e inicia sesión en menos de 2 minutos.
- **SC-002**: El 100 % de las solicitudes a funcionalidades protegidas sin sesión válida, con rol no autorizado o sobre recursos ajenos es rechazado, verificado con pruebas para cada rol.
- **SC-003**: La política de acceso rechaza el 100 % de las operaciones de un actor Negocio/Vendedor sobre recursos de un negocio distinto al suyo, verificado con pruebas de la política. Las pruebas de aislamiento con datos reales de negocios se realizan en el módulo Negocios.
- **SC-004**: El 100 % de los criterios de aceptación de HU-01, HU-02, HU-03 y HU-04 están cubiertos por pruebas que pasan.
- **SC-005**: Un usuario puede cerrar sesión y, a partir de ese momento, 0 solicitudes protegidas con esa sesión son aceptadas.
- **SC-006**: Un usuario consulta o actualiza su perfil en menos de 1 minuto en el 90 % de los intentos.

## Assumptions

- Esta funcionalidad corresponde al módulo "Usuarios y autenticación" del Monolito Modular y debe respetar Clean Architecture (ADR-001, ADR-002): la verificación de rol y pertenencia ocurre en los casos de uso.
- El primer Administrador se dispone mediante un mecanismo inicial definido en el plan; el procedimiento concreto no se especifica aquí. Esta decisión sobre la asignación de roles se tomó en la clarificación del 2026-10-29 (opción A) y ya está reflejada en la documentación de requisitos (RF-04, RF-93, RF-96) y en las historias de usuario (HU-01, HU-02, HU-04, HU-57).
- Los roles son únicos por usuario (HU-04 CA-01) y fijos en cuatro valores; el detalle de permisos por rol se define durante la implementación, conservando el principio de que cada actor accede solo a lo que le corresponde (ADR-006).
- El mecanismo concreto de autenticación y el almacenamiento de credenciales no se definen en esta especificación; se registran en ADR-009 (ADR-006 los deja abiertos).
- SC-001 y SC-006 miden tiempos de uso por parte de personas; como esta funcionalidad no incluye interfaz de usuario, se comprueban manualmente en la validación final (T064) y no mediante pruebas automáticas.
- Los datos "básicos" de perfil y de registro se limitan a lo necesario para identificar al usuario; la lista concreta se define en el plan.
- Fuera de alcance de esta funcionalidad: recuperación o cambio de contraseña, verificación del correo, autenticación con terceros, la gestión de usuarios por el Administrador (RF-92, RF-93), el registro del negocio (RF-06) y cualquier requisito no listado en RF-01 a RF-05. Las funciones de administración de roles son parte del módulo de Administración, aunque este módulo debe permitir cambiar el rol de un usuario.
- La interfaz de usuario concreta (web) y los mensajes se definen en etapas posteriores; la especificación solo exige que los errores sean claros.
- Se aplica la protección de comunicaciones exigida por RNF-12.
