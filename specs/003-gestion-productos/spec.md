# Feature Specification: Gestión de productos

**Feature Branch**: `003-gestion-productos` (no se creó rama; el trabajo continúa en `main`)

**Created**: 2026-11-03

**Status**: Implementado (T001–T050 y la capa de calidad; k6 y OWASP ZAP ejecutados el 2026-11-18 — ver tasks.md Phase 8)

**Input**: User description: "Gestión de productos del Marketplace Multivendedor: registrar productos con su información descriptiva y su categoría (HU-09), actualizar su información y su precio sin poder modificar productos de otro negocio (HU-10), activarlos o desactivarlos (HU-11) y publicarlos en el catálogo del negocio (HU-12). Cubre RF-11 a RF-17."

**Trazabilidad**: RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17 · RF-04, RF-05 (control de acceso, funcionalidad 001) · RNF-10, RNF-11, RNF-13 · DA-03 · ADR-001, ADR-002, ADR-006 · HU-09, HU-10, HU-11, HU-12 · Módulo: Productos y catálogo (SDD §10.3) · QA-01 a QA-06 (sección *Quality Attributes*)

| RF | Requisito | HU | Historia de esta especificación |
|----|-----------|----|--------------------------------|
| RF-11 | Registrar productos | HU-09 | User Story 1 |
| RF-15 | Asociar productos con categorías | HU-09 | User Story 1 |
| RF-16 | Registrar información descriptiva del producto | HU-09 | User Story 1 |
| RF-12 | Actualizar la información de un producto | HU-10 | User Story 2 |
| RF-14 | Establecer el precio de un producto | HU-10 | User Story 2 |
| RF-13 | Activar o desactivar productos | HU-11 | User Story 3 |
| RF-17 | Publicar productos en el catálogo del negocio | HU-12 | User Story 4 |

## Alcance de esta funcionalidad

**Incluye**: el ciclo de vida del producto desde el punto de vista del negocio: registrarlo con su información descriptiva, categoría y precio; actualizarlo; activarlo o desactivarlo; publicarlo en el catálogo de su negocio y retirarlo de él (despublicar, D-1); y consultar el responsable sus propios productos para verificar el resultado.

**No incluye** (pertenece a otras funcionalidades del plan de módulos): la consulta del catálogo y del detalle del producto por los Clientes, la búsqueda y el filtrado (RF-18 a RF-23, HU-13 a HU-15); el stock y la disponibilidad (RF-22 a RF-30, módulo Inventario); el carrito, incluida la restricción de agregar productos desactivados (RF-32, HU-11 CA-02, que aquí solo exige que el estado del producto exista y sea consultable); pedidos y pagos; la administración de productos por el Administrador; la eliminación definitiva de productos; imágenes del producto; la gestión de categorías (crear, modificar o eliminar categorías), también por el Administrador (D-3).

## Clarifications

### Session 2026-11-03 — decisiones del usuario

Decisiones que la documentación (requisitos, historias, SDD, ADR) no resuelve y que el usuario resolvió.

- **D-1 · Relación entre activar/desactivar (RF-13) y publicar (RF-17)**: son dos estados independientes y existe la acción de despublicar. Un producto desactivado puede estar publicado (se ve en el catálogo, pero no puede seleccionarse). Ver FR-006, FR-007, FR-010 y FR-012.
- **D-2 · Obligatoriedad del precio (RF-14)**: el precio es opcional al registrar y obligatorio para publicar. Ver FR-004 y FR-010.
- **D-3 · Forma de la categoría (RF-15)**: una categoría por producto, tomada de una lista predefinida por el sistema. La gestión administrativa de categorías queda fuera de esta funcionalidad y se definirá después si los requisitos la exigen. Ver FR-005.

### Aclaraciones declaradas (reglas no respaldadas por la documentación)

La documentación no define estas reglas. Se adoptan por coherencia con las funcionalidades 001 y 002 o por ser el mínimo necesario para que los requisitos sean verificables. Se listan para que el usuario pueda rechazarlas o cambiarlas.

- **A-1** Un producto pertenece a exactamente un negocio, el del responsable que lo registró; no cambia de negocio. (Coherente con RNF-13 y DA-03.)
- **A-2** Los datos descriptivos de un producto (RF-16) son: nombre (obligatorio, 1 a 120 caracteres) y descripción (opcional, hasta 1000 caracteres). La documentación no enumera los campos descriptivos; no se incluyen imágenes, marca, unidad de medida ni otros atributos. La categoría (RF-15) es un dato aparte (FR-005).
- **A-3** El nombre del producto no es único, ni global ni dentro del negocio. Cada producto se identifica por su identificador.
- **A-4** El precio es un valor numérico mayor que cero, con hasta 2 decimales y un máximo de 999 999,99. La documentación no define moneda ni redondeo; se asume una moneda única de la plataforma, no modelada en esta funcionalidad.
- **A-5** Un producto recién registrado queda **activo**, **no publicado** y sin precio salvo que se envíe uno.
- **A-6** Registrar, actualizar, activar/desactivar y publicar productos está permitido aunque el negocio esté desactivado (RF-09); la restricción de compra sobre negocios desactivados corresponde a catálogo y pedidos, igual que en la funcionalidad 002 (FR-012).
- **A-7** No hay límite de productos por negocio.
- **A-8** El responsable puede consultar cualquier producto propio por su identificador, con su estado de actividad y de publicación. No existe en las historias una consulta de gestión; se incluye solo porque sin ella ningún criterio de aceptación es verificable. El listado de productos de un negocio y la consulta por Clientes pertenecen a la funcionalidad de catálogo.
- **A-9** Un producto de otro negocio, o un identificador inexistente, se rechazan igual (acceso no permitido) en toda operación de gestión, sin revelar si el producto existe (consistente con la funcionalidad 002, FR-013).
- **A-10** Un usuario Negocio/Vendedor que aún no tiene negocio registrado no puede registrar productos.
- **A-11** Despublicar (D-1) no figura como requisito en RF-11 a RF-17; se incluye por la decisión D-1 como contraparte de RF-17.
- **A-12** La lista de categorías es fija (la define el sistema), la misma para todos los negocios, y los clientes y negocios no pueden ampliarla. Su contenido inicial no lo define la documentación y se fija en la planificación (`/speckit-plan`); las reglas de esta spec no dependen de qué categorías contenga. Si la lista cambia en el futuro, los productos conservan la categoría que ya tienen.
- **A-13** Un producto tiene como máximo una categoría y la categoría es opcional; un producto sin categoría puede publicarse.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar un producto (Priority: P1) — HU-09

Un usuario con rol Negocio/Vendedor registra un producto de su negocio con su información descriptiva, su categoría y su precio, para disponer de él antes de publicarlo.

**Why this priority**: sin productos no hay catálogo, inventario, carrito ni pedidos; es la base de los módulos posteriores.

**Independent Test**: iniciar sesión con un Negocio/Vendedor que tiene negocio, registrar un producto con datos válidos y comprobar que existe, que pertenece a su negocio y que otro responsable no lo ve como suyo.

**Acceptance Scenarios**:

1. **Given** un Negocio/Vendedor con sesión y con su negocio registrado, **When** registra un producto con nombre y datos válidos, **Then** el sistema crea el producto asociado a su negocio, activo y no publicado (RF-11, HU-09 CA-01, A-5).
2. **Given** el mismo usuario, **When** registra el producto con descripción, **Then** la información descriptiva queda guardada y es consultable (RF-16, HU-09 CA-02).
3. **Given** el mismo usuario, **When** registra el producto asociado a una categoría de la lista predefinida, **Then** la categoría queda asociada al producto (RF-15, HU-09 CA-03, D-3).
4. **Given** el mismo usuario, **When** intenta registrar un producto con datos obligatorios faltantes o inválidos, o con una categoría que no está en la lista predefinida, **Then** el sistema no crea el producto e indica qué debe corregirse.
8. **Given** el mismo usuario, **When** registra un producto sin precio, **Then** el producto se crea sin precio, activo y no publicado (D-2).
5. **Given** un usuario sin sesión, o con un rol distinto de Negocio/Vendedor (incluido un Cliente), **When** intenta registrar un producto, **Then** el sistema lo rechaza (RF-05, RNF-10, RNF-11).
6. **Given** un Negocio/Vendedor sin negocio registrado, **When** intenta registrar un producto, **Then** el sistema lo rechaza porque no existe un negocio al que asociarlo (A-10).
7. **Given** un Negocio/Vendedor con su negocio, **When** envía el negocio, el estado o la publicación como parte del registro, **Then** el sistema los ignora o rechaza: el producto siempre se asocia al negocio del usuario de la sesión y nace con el estado inicial definido (RNF-13).

---

### User Story 2 - Actualizar un producto y su precio (Priority: P1) — HU-10

El responsable mantiene correcta la información y el precio de sus productos. Solo puede modificar productos de su propio negocio.

**Why this priority**: el precio y la información correcta son necesarios para que el catálogo sea utilizable; incluye el aislamiento entre negocios que exige RNF-13.

**Independent Test**: con dos negocios con productos, el responsable A actualiza información y precio de un producto suyo (se refleja al consultarlo); al intentarlo sobre un producto de B, el sistema lo rechaza y el producto de B no cambia.

**Acceptance Scenarios**:

1. **Given** el responsable de un producto, **When** actualiza su información (nombre, descripción, categoría) con datos válidos, **Then** los cambios quedan guardados y se ven en consultas posteriores (RF-12, HU-10 CA-01).
2. **Given** el responsable de un producto, **When** establece o modifica su precio con un valor válido, **Then** el precio queda guardado y se ve en consultas posteriores (RF-14, HU-10 CA-02).
3. **Given** el responsable de un producto, **When** envía un precio inválido (cero, negativo, no numérico, con más de 2 decimales o sobre el máximo), **Then** el sistema rechaza el cambio, indica qué corregir y el producto no cambia.
4. **Given** el responsable de un producto, **When** envía solo algunos campos, **Then** solo esos campos se modifican y el resto permanece igual.
5. **Given** el responsable del negocio A, **When** intenta actualizar la información o el precio de un producto del negocio B, **Then** el sistema lo rechaza y el producto de B no cambia (RF-05, RNF-13, HU-10 CA-03).
6. **Given** un usuario con rol distinto de Negocio/Vendedor o sin sesión, **When** intenta actualizar un producto, **Then** el sistema lo rechaza (RF-05, RNF-10, RNF-11).
7. **Given** un producto desactivado o publicado, **When** su responsable actualiza su información o precio, **Then** los cambios se guardan y su estado de actividad y de publicación no cambian.
8. **Given** el responsable, **When** pide actualizar un producto inexistente, **Then** el sistema lo rechaza igual que uno ajeno (A-9).
9. **Given** el responsable de un producto, **When** cambia su categoría a otra de la lista predefinida, o la quita, **Then** el cambio queda guardado; una categoría fuera de la lista se rechaza y la anterior se conserva (RF-15, D-3).
10. **Given** un producto publicado, **When** su responsable intenta quitarle el precio, **Then** el sistema lo rechaza, porque un producto publicado debe tener precio, y el producto no cambia (D-2).

---

### User Story 3 - Activar o desactivar un producto (Priority: P2) — HU-11

El responsable activa o desactiva sus productos para controlar cuáles pueden ser seleccionados por los clientes.

**Why this priority**: da control operativo (por ejemplo, un producto temporalmente no ofrecido), pero el producto es utilizable sin él.

**Independent Test**: el responsable desactiva un producto propio y comprueba que su estado cambia y es consultable; lo reactiva; otro responsable no puede cambiar su estado.

**Acceptance Scenarios**:

1. **Given** un producto activo, **When** su responsable lo desactiva, **Then** el estado pasa a desactivado y así se muestra al consultarlo (RF-13, HU-11 CA-01).
2. **Given** un producto desactivado, **When** su responsable lo activa, **Then** el estado pasa a activo y así se muestra (RF-13, HU-11 CA-01).
3. **Given** un producto ya en el estado solicitado, **When** el responsable pide ese mismo estado, **Then** el producto permanece igual y el sistema responde sin error.
4. **Given** el responsable del negocio A, **When** intenta cambiar el estado de un producto del negocio B o inexistente, **Then** el sistema lo rechaza y el producto conserva su estado (RF-05, RNF-13, A-9).
5. **Given** un usuario sin sesión o con un rol distinto de Negocio/Vendedor, **When** intenta cambiar el estado de un producto, **Then** el sistema lo rechaza (RF-05, RNF-10, RNF-11).
6. **Given** un producto desactivado, **When** otro módulo consulta su estado, **Then** el estado "desactivado" está disponible para que ese módulo impida agregarlo al carrito (HU-11 CA-02, RF-32; la restricción en sí queda fuera de esta funcionalidad).

---

### User Story 4 - Publicar y despublicar un producto en el catálogo del negocio (Priority: P2) — HU-12

El responsable publica sus productos en el catálogo de su negocio para que los clientes puedan consultarlos, y puede retirarlos de él.

**Why this priority**: es lo que hace visible el producto al Cliente, pero depende de que el producto ya esté registrado y con precio.

**Independent Test**: el responsable publica un producto propio con precio y comprueba que su estado de publicación cambia a publicado; lo despublica; un producto sin precio no se puede publicar; otro responsable no puede publicar un producto ajeno.

**Acceptance Scenarios**:

1. **Given** un producto propio no publicado y con precio, **When** su responsable lo publica, **Then** el producto queda publicado en el catálogo de su negocio y así se muestra al consultarlo (RF-17, HU-12 CA-01, D-2).
2. **Given** un producto publicado, **When** se consulta el catálogo del negocio (funcionalidad de catálogo, RF-18), **Then** el producto está entre los consultables por los clientes; uno no publicado no lo está (HU-12 CA-02). Esta funcionalidad garantiza el estado de publicación; la consulta por Clientes se prueba en la de catálogo.
3. **Given** un producto ya publicado, **When** su responsable pide publicarlo de nuevo, **Then** permanece publicado y el sistema responde sin error.
4. **Given** el responsable del negocio A, **When** intenta publicar un producto del negocio B o inexistente, **Then** el sistema lo rechaza y el producto no cambia (RF-05, RNF-13, A-9).
5. **Given** un usuario sin sesión o con un rol distinto de Negocio/Vendedor, **When** intenta publicar un producto, **Then** el sistema lo rechaza (RF-05, RNF-10, RNF-11).
6. **Given** un producto sin precio, **When** su responsable intenta publicarlo, **Then** el sistema lo rechaza indicando que falta el precio y el producto permanece no publicado (D-2).
7. **Given** un producto propio publicado, **When** su responsable lo despublica, **Then** deja de formar parte del catálogo y así se muestra al consultarlo; su información, precio y estado de actividad no cambian (D-1, A-11).
8. **Given** un producto propio no publicado, **When** su responsable pide despublicarlo, **Then** permanece no publicado y el sistema responde sin error.
9. **Given** el responsable del negocio A, **When** intenta despublicar un producto del negocio B o inexistente, o lo intenta un usuario sin sesión o con un rol distinto de Negocio/Vendedor, **Then** el sistema lo rechaza y el producto no cambia (RF-05, RNF-10, RNF-11, RNF-13).
10. **Given** un producto desactivado con precio, **When** su responsable lo publica, **Then** queda publicado y desactivado a la vez; los dos estados son independientes (D-1).
11. **Given** un producto publicado, **When** su responsable lo desactiva o lo activa, **Then** su estado de publicación no cambia (D-1, FR-012).

---

### Edge Cases

- Registro con nombre vacío o con campos que exceden el largo permitido: no se crea el producto y se indica qué corregir.
- Dos productos con el mismo nombre en el mismo negocio o en negocios distintos: se permiten (A-3).
- Un Negocio/Vendedor que cambió de rol mientras tiene productos: pierde de inmediato la posibilidad de gestionarlos; los productos conservan datos, estado y publicación (consistente con la funcionalidad 002, FR-016).
- Un Negocio/Vendedor cuyo negocio está desactivado: puede seguir gestionando sus productos (A-6).
- Intento de modificar un producto ajeno: se rechaza siempre y queda registrado como evento de seguridad.
- Operar sobre un producto inexistente o con identificador de formato inválido: se rechaza como acceso no permitido, sin revelar su existencia (A-9).
- Dos solicitudes simultáneas de actualización del mismo producto: ninguna deja datos corruptos; si cambian campos distintos se conservan ambos cambios, si cambian el mismo campo prevalece el último guardado (consistente con la funcionalidad 002).
- Dos solicitudes simultáneas de activar y desactivar el mismo producto: ambas terminan sin error y el producto queda en uno de los dos estados válidos, coherente con la respuesta de la última aplicada.
- Producto desactivado y publicado a la vez: es válido (D-1); el catálogo lo mostrará como no seleccionable, regla que pertenece a catálogo y carrito.
- Producto publicado cuyo precio se intenta quitar: se rechaza (D-2).
- Categoría ausente en la lista predefinida: se rechaza; un producto sin categoría es válido y publicable (A-13).
- Cambiar el precio de un producto con pedidos o carritos previos: fuera de alcance; el efecto del cambio de precio sobre carritos y pedidos corresponde a esos módulos.
- Los datos del producto nunca exponen datos internos del usuario responsable (credenciales, correo, rol).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST permitir a un usuario autenticado con rol Negocio/Vendedor y con un negocio registrado, registrar un producto en ese negocio (RF-11, HU-09 CA-01).
- **FR-002**: El producto registrado MUST quedar asociado al negocio del usuario de la sesión y esa asociación MUST determinar quién puede gestionarlo; el negocio del producto no se recibe como dato de entrada ni cambia después (RF-11, RNF-13, A-1).
- **FR-003**: El nombre del producto MUST ser obligatorio y tener entre 1 y 120 caracteres; la descripción (hasta 1000 caracteres), la categoría (FR-005) y el precio (FR-004) MUST ser opcionales al registrar. Un dato opcional enviado vacío equivale a no tenerlo. El sistema MUST rechazar el registro o la actualización cuando un dato obligatorio falte o cualquier dato incumpla las reglas de formato y longitud, indicando qué debe corregirse (RF-11, RF-12, RF-16, A-2).
- **FR-004**: El sistema MUST permitir establecer y modificar el precio de un producto, como valor mayor que cero con hasta 2 decimales y máximo 999 999,99; un precio fuera de esas reglas MUST rechazarse sin cambiar el producto. El precio es opcional al registrar el producto, pero un producto MUST tener precio para estar publicado: no puede publicarse sin precio ni quitarse el precio a un producto publicado (RF-14, HU-10 CA-02, A-4, D-2).
- **FR-005**: El sistema MUST permitir asociar el producto con una única categoría, tomada de una lista de categorías predefinida por el sistema, al registrarlo y modificarla o quitarla después. Una categoría que no pertenezca a la lista MUST rechazarse sin cambiar el producto. La gestión de la lista (crear, modificar o eliminar categorías) queda fuera de esta funcionalidad (RF-15, HU-09 CA-03, D-3, A-12, A-13).
- **FR-006**: Todo producto MUST tener un estado de actividad con exactamente uno de dos valores: activo o desactivado. Un producto recién registrado MUST quedar activo (RF-13, A-5).
- **FR-007**: Todo producto MUST tener un estado de publicación que indique si está publicado en el catálogo de su negocio; un producto recién registrado MUST quedar no publicado (RF-17, A-5). Los estados de actividad y de publicación son independientes: un producto desactivado puede estar publicado y uno activo puede no estarlo (D-1).
- **FR-008**: El sistema MUST permitir al responsable de un producto actualizar su nombre, descripción y categoría. Solo se modifican los campos enviados; un campo opcional enviado vacío queda sin dato y el nombre no puede quedar vacío (RF-12, HU-10 CA-01).
- **FR-009**: El sistema MUST permitir al responsable de un producto activarlo o desactivarlo; solicitar el estado que ya tiene MUST completarse sin error ni cambios (RF-13, HU-11 CA-01).
- **FR-010**: El sistema MUST permitir al responsable de un producto publicarlo en el catálogo de su negocio, siempre que tenga precio, y despublicarlo (retirarlo del catálogo); solicitar el estado de publicación que el producto ya tiene MUST completarse sin error ni cambios. Publicar un producto sin precio MUST rechazarse indicando que falta el precio (RF-17, HU-12 CA-01, D-1, D-2, A-11).
- **FR-011**: Los estados de actividad y de publicación MUST formar parte de la información consultable del producto, para que los módulos de catálogo y carrito apliquen sus reglas (RF-13, RF-17, HU-11 CA-02, HU-12 CA-02).
- **FR-012**: Actualizar la información o el precio de un producto MUST NOT modificar sus estados de actividad ni de publicación; cambiar uno de los estados MUST NOT modificar la información ni el precio.
- **FR-013**: El sistema MUST permitir al responsable consultar los productos de su propio negocio por su identificador, con todos sus datos y estados, incluidos los desactivados y los no publicados (A-8).
- **FR-014**: El sistema MUST impedir que el responsable de un negocio registre en, modifique, active, desactive, publique o despublique productos de otro negocio; la verificación MUST ocurrir en los casos de uso usando la política de acceso reutilizable de la funcionalidad 001. Operar sobre un producto inexistente MUST rechazarse igual que sobre un producto ajeno, sin revelar si existe (RF-05, RNF-13, funcionalidad 001 FR-010, A-9).
- **FR-015**: El sistema MUST rechazar toda operación de gestión de productos (registrar, actualizar, activar o desactivar, publicar, consultar los propios) solicitada sin sesión válida, indicando que se requiere iniciar sesión, o solicitada por un usuario cuyo rol no sea Negocio/Vendedor, indicando que no tiene permiso. El rechazo MUST ser uniforme sin importar cómo se invoque la operación (RF-05, RNF-10, RNF-11).
- **FR-016**: Cada rechazo por falta de sesión, de rol o de pertenencia en estas operaciones MUST generar un evento de seguridad con el usuario responsable cuando exista, la operación y el motivo, y la fecha y hora (criterio de trazabilidad de la funcionalidad 001 FR-013; RF-97 a RF-99 como referencia).
- **FR-017**: Un cambio de rol del responsable MUST aplicarse en su siguiente solicitud: quien deja de ser Negocio/Vendedor MUST dejar de poder gestionar sus productos, sin que estos pierdan información ni estado (RF-04, funcionalidad 001 FR-014).
- **FR-018**: Las respuestas del sistema sobre productos MUST NOT incluir datos del usuario responsable como credenciales, correo de acceso o rol.

### Key Entities

- **Producto**: bien o servicio que un negocio ofrece. Tiene un identificador, un nombre obligatorio, una descripción y una categoría opcionales, un precio, un estado de actividad (activo o desactivado), un estado de publicación (publicado o no publicado) y un negocio al que pertenece.
- **Categoría**: clasificación del producto (RF-15), un valor de la lista predefinida por el sistema; un producto tiene como máximo una (D-3, A-12).
- **Precio**: valor monetario del producto (RF-14), en la moneda única de la plataforma, no modelada aquí (A-4).
- **Estado de actividad**: activo o desactivado; controla si el producto puede ser seleccionado por los clientes (RF-13).
- **Estado de publicación**: indica si el producto forma parte del catálogo visible de su negocio (RF-17).
- **Catálogo del negocio**: conjunto de productos publicados de un negocio. En esta funcionalidad se define solo por el estado de publicación de cada producto; su consulta pertenece a la funcionalidad de catálogo.
- **Negocio responsable**: negocio al que pertenece el producto, definido en la funcionalidad 002. El usuario Negocio/Vendedor asociado a ese negocio es el único que puede gestionar el producto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un responsable registra un producto con sus datos básicos en menos de 2 minutos.
- **SC-002**: El 100 % de las operaciones de actualización, cambio de estado y publicación solicitadas por un usuario sobre un producto de otro negocio son rechazadas, verificado con al menos dos negocios con productos reales y con cada rol.
- **SC-003**: El 100 % de las operaciones de gestión de productos solicitadas sin sesión válida o por un rol distinto de Negocio/Vendedor son rechazadas.
- **SC-004**: Tras registrar, actualizar, cambiar el precio, activar/desactivar o publicar un producto, el 100 % de las consultas posteriores del responsable muestran el valor nuevo.
- **SC-005**: El 100 % de los productos no publicados queda identificable como tal y el 100 % de los publicados como publicados, de modo que el módulo de catálogo pueda mostrar a los clientes únicamente los publicados.
- **SC-006**: Ninguna operación válida sobre un producto altera productos de otros negocios ni los estados no solicitados del producto (verificado con pruebas).
- **SC-007**: El 100 % de los criterios de aceptación de HU-09, HU-10, HU-11 y HU-12 están cubiertos por pruebas que pasan.

## Quality Attributes *(mandatory para esta funcionalidad)*

Atributos de calidad **medibles** del módulo Productos, definidos como escenarios (estímulo → condición → respuesta → métrica → umbral). Solo se incluyen atributos con alcance real en esta funcionalidad. Los **umbrales son criterios de aceptación propuestos** para un proyecto académico en una máquina local; **no son resultados**. Los resultados los produce cada herramienta y se consolidan en [reports/quality/summary/resumen-calidad.md](../../reports/quality/summary/resumen-calidad.md); lo que no se ha ejecutado figura como `PENDIENTE`. Matriz global: [docs/calidad/atributos-de-calidad.md](../../docs/calidad/atributos-de-calidad.md) · trazabilidad: [docs/calidad/trazabilidad.md](../../docs/calidad/trazabilidad.md).

**Prueba ≠ validación ≠ medición.** Prueba: el comportamiento es correcto (Jest: «el usuario no autorizado recibe 403»). Validación: la solución satisface el escenario (el contrato OpenAPI coincide con la API). Medición: valor cuantitativo del atributo (k6: «el p95 es X ms»).

### QA-01 — Rendimiento

| Campo | Contenido |
|-------|-----------|
| **ID / Atributo** | QA-01 · Rendimiento |
| **Importancia** | Media-alta: la gestión de productos es operación frecuente de los negocios (DA-02, RNF-02) |
| **Escenario de calidad** | Cuando varios vendedores operan sus productos a la vez, la API mantiene tiempos de respuesta aceptables |
| **Estímulo** | 5 usuarios virtuales (cada uno un vendedor distinto) ejecutan en bucle: registrar, consultar, actualizar, cambiar estado y publicar un producto |
| **Condición** | Backend y PostgreSQL locales, sin caché, base de datos de desarrollo o pruebas, ~45 s de carga (10 s de subida, 30 s sostenidos, 5 s de bajada) |
| **Respuesta esperada** | Todas las operaciones se completan con el código documentado y dentro de los umbrales |
| **Métrica** | Latencia p50, p95 y p99 (global y por operación) · throughput (req/s) · tasa de error HTTP · usuarios virtuales |
| **Umbral** | p50 < 200 ms · p95 < 500 ms · p99 < 1000 ms · throughput ≥ 10 req/s con 5 VU · tasa de error < 1 % |
| **Herramienta** | k6 (`backend/tests/performance/productos.js`) |
| **Evidencia** | `reports/quality/performance/productos-resumen.json` |
| **Resultado** | k6 (2026-11-18, imagen Docker `grafana/k6`, 5 VU, 45 s, 822 solicitudes): p50 **14,21 ms** · p95 **168,57 ms** · p99 **464,36 ms** · throughput **17,23 req/s** · errores **0 %** — los cinco cumplen su umbral (**PASS**) |
| **Requisito relacionado** | RNF-02 · RF-11, RF-12, RF-13, RF-17 · DA-02 |
| **Decisión / táctica** | ADR-009 (PostgreSQL) · SDD §7.3 *Optimización de acceso a datos* (acceso por clave, índice `ix_productos_negocio`, actualización de solo las columnas modificadas). ADR-005 (caché) **no se aplica** a la gestión |

### QA-02 — Seguridad

| Campo | Contenido |
|-------|-----------|
| **ID / Atributo** | QA-02 · Seguridad |
| **Importancia** | Muy alta (DA-03): es el núcleo multivendedor, ningún negocio toca los productos de otro |
| **Escenario de calidad** | Un usuario sin sesión, con rol incorrecto o sin pertenencia al producto no puede leerlo ni modificarlo, y el intento queda registrado |
| **Estímulo** | Solicitudes a los 5 endpoints: sin sesión; con rol Cliente, Repartidor o Administrador; Negocio/Vendedor sin negocio; vendedor sobre un producto de otro negocio, inexistente o con identificador inválido; campos no declarados (`negocioId`, `estado`, `publicado`) |
| **Condición** | Dos negocios reales con productos en la misma base; sesión por cookie `HttpOnly`; rol y pertenencia leídos en cada solicitud |
| **Respuesta esperada** | 401 sin sesión; 403 por rol o pertenencia (un producto ajeno e inexistente responden igual, nunca 404); 400 por campos no declarados; el producto ajeno no cambia; un evento `ACCESO_RECHAZADO` por rechazo; ninguna respuesta incluye datos del responsable |
| **Métrica** | Pruebas de rechazo aprobadas / ejecutadas · alertas de riesgo Alto detectadas |
| **Umbral** | 100 % de las pruebas de rechazo aprobadas · 0 alertas de riesgo Alto |
| **Herramienta** | Jest + supertest (autorización) · OWASP ZAP (análisis dinámico básico) |
| **Evidencia** | `reports/quality/summary/jest-resultados.json` · `reports/quality/security/zap-reporte.json` |
| **Resultado** | Pruebas de rechazo: **116/116 aprobadas (PASS)** · ZAP: **PASS** (0 alertas de riesgo Alto, 2026-11-18) |
| **Requisito relacionado** | RNF-10, RNF-11, RNF-12, RNF-13 · RF-05 · FR-014 a FR-016, FR-018 · SC-002, SC-003 |
| **Decisión / táctica** | ADR-006 (autenticación y autorización por roles) · ADR-009 (sesión en servidor, HTTPS) · SDD §7.3 *Autenticación*, *Autorización basada en roles*, *Aislamiento entre negocios* |

### QA-03 — Mantenibilidad

| Campo | Contenido |
|-------|-----------|
| **ID / Atributo** | QA-03 · Mantenibilidad |
| **Importancia** | Muy alta (DA-06): el módulo debe poder cambiar sin romper a los demás |
| **Escenario de calidad** | Un desarrollador modifica o amplía Productos sin tocar el dominio de otros módulos y sin romper las reglas de arquitectura |
| **Estímulo** | Cambio de código en cualquier capa del módulo Productos |
| **Condición** | Monolito Modular con Clean Architecture; reglas de capas y de módulos verificadas por herramienta |
| **Respuesta esperada** | El análisis estático no reporta errores ni importaciones ilegales, ninguna función de Productos es excesivamente compleja y no hay duplicación significativa |
| **Métrica** | Errores de ESLint · importaciones ilegales entre capas/módulos · funciones con complejidad ciclomática > 10 · porcentaje de código duplicado |
| **Umbral** | 0 · 0 · 0 · ≤ 3 % |
| **Herramienta** | ESLint (reglas `no-restricted-imports` y `complexity`) · jscpd |
| **Evidencia** | `reports/quality/maintainability/` |
| **Resultado** | Errores: **0 (PASS)** · importaciones ilegales: **0 (PASS)** · complejidad en Productos: **0 funciones > 10 (PASS)** · duplicación: **2,11 % (PASS)** |
| **Requisito relacionado** | DA-06 *(sin RNF propio en requisitos/04: brecha documental registrada)* · FR-014 |
| **Decisión / táctica** | ADR-001 (Monolito Modular) · ADR-002 (Clean Architecture) · SDD §7.3 *Separación de responsabilidades*, *Bajo acoplamiento*, *Alta cohesión*, *Abstracción de infraestructura* |

### QA-04 — Testabilidad

| Campo | Contenido |
|-------|-----------|
| **ID / Atributo** | QA-04 · Testabilidad |
| **Importancia** | Alta: la funcionalidad se desarrolla guiada por pruebas (Principio VIII de la constitución) |
| **Escenario de calidad** | Las reglas de Productos pueden verificarse sin base de datos ni HTTP (dominio y casos de uso) y de punta a punta con ellos |
| **Estímulo** | Ejecución de la suite de pruebas del backend |
| **Condición** | Puertos simulados para unitarias; PostgreSQL local y supertest para integración y concurrencia |
| **Respuesta esperada** | Todas las pruebas pasan y el código del módulo está cubierto |
| **Métrica** | Cobertura de líneas (módulo; dominio + aplicación) · cobertura de ramas (dominio + aplicación) · pruebas aprobadas / totales |
| **Umbral** | Líneas ≥ 85 % (módulo) y ≥ 90 % (dominio + aplicación) · ramas ≥ 80 % · 100 % aprobadas |
| **Herramienta** | Jest Coverage |
| **Evidencia** | `reports/quality/coverage/resumen-cobertura.md` · `reports/quality/summary/jest-resultados.json` |
| **Resultado** | Líneas del módulo **99,09 % (PASS)** · líneas dominio + aplicación **100 % (PASS)** · ramas dominio + aplicación **96,23 % (PASS)** · **802/802 aprobadas, 56 suites (PASS)** |
| **Requisito relacionado** | DA-06 · SC-007 *(sin RNF propio: subcaracterística de mantenibilidad)* |
| **Decisión / táctica** | ADR-002 (los puertos permiten probar sin infraestructura) · ADR-009 (Jest, supertest) · SDD §7.3 *Abstracción de infraestructura* |

### QA-05 — Interoperabilidad

| Campo | Contenido |
|-------|-----------|
| **ID / Atributo** | QA-05 · Interoperabilidad |
| **Importancia** | Media: el futuro cliente web y otros consumidores dependen del contrato REST |
| **Escenario de calidad** | Un cliente que sigue el contrato publicado consume la API de Productos y recibe exactamente lo documentado |
| **Estímulo** | Llamadas a los 5 endpoints (éxito y errores 400/401/403) desde la suite de contrato y desde una colección Postman |
| **Condición** | REST sobre HTTP, cuerpos JSON, autenticación por cookie, contrato en `docs/api/openapi.yaml` |
| **Respuesta esperada** | Rutas, métodos, códigos de éxito, esquemas de petición y de respuesta y formato de errores coinciden con el contrato; el precio viaja como cadena decimal |
| **Métrica** | Pruebas de conformidad OpenAPI aprobadas · aserciones de la colección Postman aprobadas |
| **Umbral** | 100 % · 100 % |
| **Herramienta** | OpenAPI + Jest + Ajv · Postman (newman) |
| **Evidencia** | `reports/quality/summary/jest-resultados.json` · `reports/quality/interoperability/` |
| **Resultado** | Conformidad OpenAPI: **12/12 (PASS)** · Postman/newman: **84/84 aserciones (PASS)** |
| **Requisito relacionado** | FR-003 a FR-005, FR-010, FR-011 *(sin RNF propio: atributo derivado del contrato REST, brecha documental registrada)* |
| **Decisión / táctica** | ADR-009 (API REST con JSON y validación de forma en la frontera) · contrato explícito + DTO con lista blanca |

### QA-06 — Disponibilidad

| Campo | Contenido |
|-------|-----------|
| **ID / Atributo** | QA-06 · Disponibilidad |
| **Importancia** | Media: alcance básico; no hay infraestructura de alta disponibilidad |
| **Escenario de calidad** | La API responde y un fallo en una operación no tumba el servicio |
| **Estímulo** | `GET /salud` y la carga ligera de QA-01 |
| **Condición** | API y PostgreSQL locales; un error de dominio se traduce a una respuesta controlada, no a una caída |
| **Respuesta esperada** | `GET /salud` responde 200 (`ok`) con la base de datos disponible o 503 (`degradado`) sin datos internos; durante la carga prácticamente todas las solicitudes terminan con éxito |
| **Métrica** | Pruebas de salud aprobadas · porcentaje de solicitudes exitosas durante la carga |
| **Umbral** | 100 % · ≥ 99 % |
| **Herramienta** | Jest + supertest (`GET /salud`) · k6 |
| **Evidencia** | `reports/quality/summary/jest-resultados.json` · `reports/quality/performance/productos-resumen.json` |
| **Resultado** | Salud: **4/4 (PASS)** · solicitudes exitosas bajo carga (k6): **100 % (822 de 822), PASS** |
| **Requisito relacionado** | RNF-07, RNF-08 · DA-04 |
| **Decisión / táctica** | ADR-001 (un fallo localizado no interrumpe el resto) · SDD §7.3 *Manejo de errores* y *Monitoreo* (comprobación de salud, filtros de errores) |

## Assumptions

- Esta funcionalidad corresponde al módulo "Productos y catálogo" del Monolito Modular y respeta Clean Architecture (ADR-001, ADR-002): rol y pertenencia se verifican en los casos de uso, usando la política de acceso reutilizable del módulo Usuarios y autenticación (ADR-006) y el negocio del responsable que expone el módulo Negocios (funcionalidad 002).
- La funcionalidad 001 (usuarios, sesión, roles, política de acceso, eventos de seguridad) y la 002 (negocios y su asociación con el responsable) ya están implementadas y se reutilizan sin modificar sus reglas.
- Las aclaraciones declaradas A-1 a A-13 de la sección Clarifications forman parte de esta especificación mientras el usuario no las modifique.
- Las decisiones D-1, D-2 y D-3 fueron resueltas por el usuario el 2026-11-03 y no quedan decisiones pendientes que bloqueen la planificación. El contenido inicial de la lista de categorías se fija en `/speckit-plan` (A-12).
- El stock y la disponibilidad no forman parte del producto en esta funcionalidad; pertenecen al módulo Inventario (RF-22 a RF-30). Registrar un producto no crea ni exige stock.
- SC-001 mide tiempo de uso por parte de personas; como esta funcionalidad no incluye interfaz de usuario, se comprueba manualmente en la validación final y no mediante pruebas automáticas.
- Se aplica la protección de comunicaciones exigida por RNF-12 y los mensajes de error deben ser claros (consistente con las funcionalidades 001 y 002).
