<!--
Sync Impact Report
==================
Version change: (plantilla sin ratificar) → 1.0.0
Bump rationale: primera ratificación de la constitución; MAJOR inicial.

Principios añadidos (todos nuevos, derivados de la documentación existente):
  I.    Desarrollo guiado por especificaciones
  II.   Trazabilidad extremo a extremo
  III.  Monolito Modular (ADR-001)
  IV.   Clean Architecture dentro de cada módulo (ADR-002)
  V.    Consistencia del inventario (NO NEGOCIABLE) (ADR-003, ADR-005)
  VI.   Seguridad y control de acceso (ADR-006)
  VII.  Integridad del flujo de compra y entrega (ADR-004, ADR-007, ADR-008)
  VIII. Pruebas verificables
  IX.   Evolución incremental y alcance acotado
  X.    Documentación como parte del desarrollo

Secciones añadidas: Restricciones del proyecto; Flujo de desarrollo y puertas de calidad.
Secciones eliminadas: ninguna (se reemplazaron los placeholders de la plantilla).

Plantillas:
  ✅ .specify/templates/plan-template.md (Constitution Check con puertas concretas)
  ✅ .specify/templates/tasks-template.md (pruebas no son opcionales para requisitos de la constitución)
  ✅ .specify/templates/spec-template.md (sin cambios necesarios; ver nota en Flujo de desarrollo)
  ⚠ .specify/templates/commands/*.md: no existe el directorio; nada que revisar.

TODOs diferidos:
  - Ninguno. RATIFICATION_DATE se fija en la fecha de adopción de este documento
    porque no existe una constitución previa en el repositorio.
-->
# Constitución del Marketplace Multivendedor

Proyecto académico de Arquitectura de Software. Esta constitución se deriva de
la documentación existente (propuesta, requisitos, historias de usuario,
estilo y enfoque arquitectónico, ADR-001 a ADR-008 y SDD). No introduce
tecnologías, módulos, actores ni reglas de negocio que esa documentación no
respalde.

## Principios fundamentales

### I. Desarrollo guiado por especificaciones

Toda funcionalidad MUST partir de una especificación escrita antes de
implementarse. El orden es: requisito (RF/RNF) → historia de usuario (HU) con
criterios de aceptación → especificación de la funcionalidad → plan → tareas →
código.

- Ningún código MUST escribirse sin una especificación que lo respalde.
- Si la documentación no define un aspecto, MUST resolverse (clarificación y
  actualización del documento correspondiente) antes de implementarlo. Los
  aspectos listados en `requisitos/03-requisitos-funcionales.md` §3.15
  (reservas, estados de pedido y subpedido, cancelación, asignación de
  repartidores, entrega por pedido o por subpedido, confirmación de recojo,
  eventos de notificación, alcance de administración) MUST definirse antes de
  implementar los requisitos que dependen de ellos (RF-53, RF-69, RF-74,
  RF-75, RF-76 y los RF-84 a RF-88).
- La implementación MUST NOT contradecir los ADR aceptados. Un cambio de
  decisión se hace mediante un ADR nuevo o enmendado, nunca en el código.

*Justificación*: el proyecto ya cuenta con requisitos, historias y decisiones
aprobadas; el código es el último eslabón de esa cadena, no su origen.

### II. Trazabilidad extremo a extremo

Todo artefacto MUST poder rastrearse a lo largo de la cadena documentada en el
SDD (§6 y §18): requisitos → atributos de calidad → drivers (DA-01 a DA-08) →
decisiones (ADR) → módulos y componentes → código y pruebas.

- Cada especificación, plan y tarea MUST citar los identificadores que
  satisface (RF-xx, RNF-xx, HU-xx, DA-xx, ADR-xxx).
- Cada commit o pull request que implemente comportamiento MUST referenciar al
  menos un RF o HU.
- El sistema MUST registrar las operaciones relevantes sobre pedidos, pagos,
  inventario y entregas, con el usuario responsable y la fecha y hora
  (RF-97 a RF-99), y MUST permitir relacionar pedido, pago, actualización de
  inventario, movimiento de inventario y entrega de una misma compra (RF-100).

*Justificación*: la trazabilidad es un driver (DA-07) y el propio SDD se
define como el documento que la mantiene.

### III. Monolito Modular (ADR-001)

El sistema MUST ser una aplicación integrada organizada en módulos con
responsabilidades definidas. Los módulos son los documentados: Usuarios y
autenticación, Negocios, Productos y catálogo, Inventario, Carrito, Pedidos,
Pagos, Recojo, Delivery, Notificaciones, Administración y Auditoría.

- Un módulo MUST NOT acceder a los datos internos de otro; la interacción se
  hace mediante interfaces y casos de uso.
- Las dependencias entre módulos MUST ser las mínimas necesarias (bajo
  acoplamiento, alta cohesión).
- La división en servicios o infraestructura distribuida MUST NOT introducirse
  sin un ADR que la justifique; la evolución de un módulo hacia mayor
  independencia solo procede cuando una necesidad de escala lo requiera.
- Agregar o eliminar un módulo MUST reflejarse en ADR-001, el SDD y los
  diagramas.

*Justificación*: reduce la complejidad operativa inicial y permite coordinar de
forma centralizada operaciones que exigen consistencia, como inventario y
pedidos.

### IV. Clean Architecture dentro de cada módulo (ADR-002)

Cada módulo MUST organizarse en cuatro capas: Presentación, Aplicación,
Dominio e Infraestructura.

- Las dependencias MUST apuntar hacia adentro: Presentación → Aplicación →
  Dominio; la Infraestructura implementa interfaces definidas por las capas
  internas.
- El Dominio MUST NOT depender de frameworks, bases de datos, caché, mecanismos
  de autenticación ni proveedores externos.
- La Presentación MUST NOT contener reglas de negocio.
- La Aplicación contiene los casos de uso y define los puertos que necesita de
  la infraestructura.
- Todo servicio externo (pagos, notificaciones), la persistencia y la caché
  MUST consumirse mediante una interfaz interna con su implementación en
  Infraestructura.

*Justificación*: sostiene la mantenibilidad (DA-06) y permite probar reglas de
negocio y casos de uso sin base de datos ni servicios externos.

### V. Consistencia del inventario (NO NEGOCIABLE) (ADR-003, ADR-005)

El sistema MUST NOT permitir sobreventa. Es la preocupación arquitectónica de
mayor prioridad junto con la seguridad (DA-05).

- Toda confirmación de compra MUST validar la disponibilidad en el momento de
  confirmar (RF-29, RNF-16); una validación en la interfaz no es suficiente.
- Las operaciones concurrentes sobre el mismo inventario MUST controlarse de
  modo que no se confirmen más unidades de las disponibles (RF-30, RNF-15).
- La validación, la reducción de stock y el registro del movimiento MUST
  ejecutarse como una unidad transaccional: se aplica completa o no se aplica
  (RNF-17).
- Todo cambio de stock MUST generar un movimiento de inventario relacionado con
  la operación que lo originó (RF-27, RNF-18).
- Las reglas de consistencia pertenecen al Dominio; la Infraestructura solo
  implementa el mecanismo de persistencia.
- El stock usado para validar o actualizar una compra MUST leerse siempre de la
  fuente principal de datos, nunca de la caché. El stock mostrado en el
  catálogo es referencial.
- Un negocio MUST solo modificar su propio inventario.

*Justificación*: el inventario determina qué puede venderse; un stock incorrecto
genera pedidos incumplibles.

### VI. Seguridad y control de acceso (ADR-006)

La seguridad es un driver de prioridad muy alta (DA-03).

- Todo acceso a funcionalidades protegidas MUST requerir un usuario autenticado
  (RNF-10).
- Cada usuario MUST tener un rol de entre los cuatro definidos: Cliente,
  Negocio/Vendedor, Repartidor o Administrador (RF-04). No se crean otros roles
  sin enmendar la documentación.
- Cada caso de uso MUST verificar rol y pertenencia del recurso en la capa de
  Aplicación, no solo en la interfaz. Toda solicitud que no cumpla las
  condiciones MUST rechazarse.
- Un negocio MUST NOT acceder ni modificar información de otro negocio (RNF-13);
  un cliente MUST NOT acceder al carrito ni a los pedidos de otro cliente
  (RF-39); un repartidor MUST acceder solo a las entregas que le fueron
  asignadas (RF-79); solo el Administrador accede a las funciones de
  administración (RF-96).
- La información sensible de compras y pagos MUST protegerse frente a accesos
  no autorizados (RF-64, RNF-14) y las comunicaciones MUST protegerse
  (RNF-12).
- Los mecanismos técnicos de autenticación y el almacenamiento de credenciales
  MUST quedar aislados en Infraestructura.

*Justificación*: la plataforma reúne actores con permisos distintos y varios
negocios que comparten datos y servicios.

### VII. Integridad del flujo de compra y entrega (ADR-004, ADR-007, ADR-008)

El flujo documentado es Carrito → Pedido general → Subpedidos → Pago →
Recojo o Delivery → Entrega, y MUST respetarse.

- El pedido general MUST dividirse en subpedidos, uno por negocio, y cada
  subpedido MUST contener solo productos de ese negocio (RF-43, RF-44). Un
  negocio MUST gestionar únicamente sus subpedidos (RF-49).
- La disponibilidad MUST validarse por cada subpedido antes de confirmar el
  pedido (RF-45). Si no hay disponibilidad suficiente o el pago no se aprueba,
  el pedido MUST NOT continuar, y la disponibilidad comprometida MUST tratarse
  de forma coherente con ADR-003.
- Los pagos MUST integrarse mediante una interfaz interna y un adaptador de
  Infraestructura; el dominio y la aplicación MUST NOT conocer al proveedor.
  Los resultados se representan con estados internos (aprobado, rechazado,
  pendiente, error de comunicación, cancelado). Un error de comunicación MUST
  NOT considerarse aprobado (RF-59), y las confirmaciones posteriores MUST
  actualizar el pago y el pedido (RF-62).
- Un pedido con pago no aprobado MUST NOT avanzar hacia recojo ni entrega
  (RF-70, ADR-008).
- Una entrega MUST tener un repartidor asignado antes de ejecutarse (RF-77) y
  conservar su relación con el pedido y los subpedidos (RF-75). Delivery no
  gestiona pagos ni modifica las reglas de inventario.
- La caché MUST ser selectiva y auxiliar (ADR-005): solo catálogo, productos y
  datos públicos de negocios; MUST NOT usarse para stock en compras ni para el
  estado de pagos, pedidos o entregas en proceso; su falla MUST NOT impedir el
  funcionamiento del sistema.
- Un fallo en el envío de una notificación MUST NOT impedir completar la
  operación que la originó (RF-89).

*Justificación*: son las reglas de negocio de las decisiones aceptadas que más
se prestan a interpretaciones incorrectas durante la implementación.

### VIII. Pruebas verificables

Todo comportamiento especificado MUST poder verificarse con pruebas.

- Cada criterio de aceptación de una historia de usuario MUST tener al menos
  una prueba que lo verifique, identificada con el HU y RF que cubre.
- Las reglas de dominio y los casos de uso MUST poder probarse sin base de
  datos ni servicios externos; los servicios externos MUST sustituirse por sus
  interfaces en las pruebas (ADR-002, ADR-004).
- Las reglas de consistencia del inventario MUST contar con una prueba de
  concurrencia basada en el escenario documentado: stock 2, dos clientes
  solicitan 2 unidades; solo una compra se confirma y la otra se rechaza.
- Las reglas de autorización MUST probarse en los casos negativos: rol
  incorrecto y recurso de otro negocio o cliente.
- Los resultados de pago no exitosos (rechazado, pendiente, error de
  comunicación, cancelado, confirmación posterior) MUST contar con pruebas.
- Una funcionalidad no se considera terminada hasta que sus pruebas pasen.

*Justificación*: los atributos de calidad críticos (consistencia, seguridad)
solo son demostrables con pruebas; la arquitectura está diseñada para
facilitarlas.

### IX. Evolución incremental y alcance acotado

El sistema MUST construirse por incrementos pequeños, cada uno entregable y
verificable de forma independiente.

- Cada incremento MUST corresponder a una o más historias de usuario completas
  y priorizadas.
- El alcance MUST limitarse a lo definido en `docs/propuesta/01-descripcion-y-alcance.md`.
  Lo declarado fuera del alcance inicial (sistema contable, facturación
  electrónica avanzada, múltiples empresas de transporte, recomendaciones con
  IA, fidelización, expansión internacional, aplicaciones móviles nativas por
  actor) MUST NOT implementarse sin ampliar primero el alcance en la
  documentación.
- La complejidad adicional (nuevas abstracciones, tecnologías, procesamiento
  asíncrono, división de módulos) MUST justificarse con un driver o requisito
  concreto.
- Las decisiones tecnológicas concretas que los ADR dejan abiertas (proveedor de
  pagos, mecanismo de caché y tiempos de validez, base de datos, mecanismo de
  autenticación, estados concretos) MUST decidirse y documentarse al momento de
  implementar, sin alterar las decisiones conceptuales aceptadas.

*Justificación*: el proyecto se desarrolla de forma progresiva y debe poder
demostrarse funcionalmente.

### X. Documentación como parte del desarrollo

La documentación es un entregable del mismo nivel que el código.

- Un cambio que afecte requisitos, historias, arquitectura o decisiones MUST
  actualizar el documento correspondiente en el mismo cambio (RF, HU, ADR, SDD,
  diagramas).
- Toda decisión arquitectónica nueva o modificada MUST registrarse como ADR con
  estado, contexto, problema, decisión, drivers, justificación, consecuencias,
  relación con otros ADR y trazabilidad, siguiendo el formato de los ADR
  existentes.
- Los documentos MUST permanecer consistentes entre sí; una inconsistencia
  detectada MUST corregirse o registrarse como pendiente de definición, nunca
  resolverse de forma silenciosa en el código.
- Los commits MUST describir el cambio de forma que permita reconstruir su
  motivo (el repositorio usa el prefijo `docs:` para cambios de documentación).

*Justificación*: el SDD es el documento de referencia de la arquitectura y solo
sirve si refleja el estado real del sistema.

## Restricciones del proyecto

- **Arquitectura**: Monolito Modular + Clean Architecture; modelo de pedido
  general con subpedidos por negocio; pagos y notificaciones mediante servicios
  externos detrás de interfaces; caché selectiva; persistencia centralizada.
- **Actores**: Cliente, Negocio/Vendedor, Repartidor, Administrador.
- **Atributos de calidad**: rendimiento, escalabilidad, disponibilidad,
  seguridad, consistencia, mantenibilidad, trazabilidad y usabilidad
  (DA-01 a DA-08). Ante conflicto, prevalecen la seguridad (DA-03), la
  consistencia del inventario (DA-05) y la mantenibilidad (DA-06), que son los
  drivers de prioridad "muy alta".
- **Disponibilidad**: los componentes MUST manejar errores de forma controlada
  y un fallo localizado MUST NOT interrumpir innecesariamente funcionalidades
  que puedan seguir operativas (RNF-08).
- **Terminología**: "SDD" en `docs/SDD/SDD.md` significa *Software Design
  Description*; el desarrollo guiado por especificaciones de esta constitución
  se realiza con los artefactos de `specs/` (spec, plan, tareas).

## Flujo de desarrollo y puertas de calidad

1. **Especificar**: la especificación de una funcionalidad MUST citar las HU y
   RF que cubre y no contradecir los ADR.
2. **Planificar**: el plan MUST superar la verificación de constitución
   (Constitution Check) descrita en `.specify/templates/plan-template.md`.
3. **Tareas**: las tareas MUST agruparse por historia de usuario e incluir las
   pruebas exigidas por el Principio VIII.
4. **Implementar**: respetar capas y módulos; el código MUST respetar la
   dirección de dependencias del Principio IV.
5. **Revisar**: toda revisión MUST verificar el cumplimiento de esta
   constitución y la trazabilidad a RF/HU/ADR.
6. **Documentar**: actualizar documentos afectados antes de dar por cerrada la
   funcionalidad.

## Gobernanza

- Esta constitución prevalece sobre otras prácticas de desarrollo del proyecto.
  Los ADR, requisitos y el SDD son su fuente; ante conflicto, MUST resolverse
  corrigiendo el documento que corresponda mediante enmienda, no ignorándolo.
- **Enmiendas**: toda enmienda MUST documentarse con su motivo, actualizar la
  versión y el Sync Impact Report, y propagarse a las plantillas de
  `.specify/templates/` y a los documentos afectados.
- **Versionado** (semántico): MAJOR para eliminación o redefinición
  incompatible de principios o gobernanza; MINOR para nuevos principios o
  secciones o ampliación sustancial; PATCH para aclaraciones y correcciones de
  redacción.
- **Cumplimiento**: cada plan MUST incluir la verificación de constitución y
  toda desviación MUST justificarse en la tabla de Complexity Tracking del plan.
  Los principios V (consistencia del inventario) y VI (seguridad) no admiten
  excepciones sin un ADR aprobado.
- **Revisión**: la constitución se revisa cuando se agrega o modifica un ADR, y
  al cierre de cada incremento.

**Version**: 1.0.0 | **Ratified**: 2026-10-29 | **Last Amended**: 2026-10-29
