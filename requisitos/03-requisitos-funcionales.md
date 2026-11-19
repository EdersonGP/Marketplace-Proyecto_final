# 03. Requisitos funcionales

## 3.1 Introducción

Los requisitos funcionales describen las funciones y comportamientos que
debe proporcionar el sistema para cumplir con los objetivos definidos en
la propuesta.

Los requisitos se organizan según los principales módulos funcionales del
Marketplace.

---

## 3.2 Gestión de usuarios y autenticación

| ID | Requisito funcional |
|---|---|
| RF-01 | El sistema debe permitir registrar nuevos usuarios. |
| RF-02 | El sistema debe permitir iniciar y cerrar sesión. |
| RF-03 | El sistema debe permitir gestionar la información básica del perfil del usuario. |
| RF-04 | El sistema debe permitir asignar roles según el tipo de usuario. |
| RF-05 | El sistema debe controlar el acceso a las funcionalidades según el rol asignado. |

Los roles iniciales serán:

- Cliente.
- Negocio/Vendedor.
- Repartidor.
- Administrador.

Reglas de asignación de roles (ADR-006; clarificaciones de
`specs/001-usuarios-autenticacion-roles/`):

- Cada usuario tiene exactamente un rol.
- El usuario que se registra por cuenta propia recibe inicialmente el rol
  Cliente y no puede elegir otro en el registro.
- Los roles Negocio/Vendedor, Repartidor y Administrador los asigna un
  Administrador (RF-93).

---

## 3.3 Gestión de negocios

| ID | Requisito funcional |
|---|---|
| RF-06 | El sistema debe permitir registrar un negocio. |
| RF-07 | El sistema debe permitir actualizar la información del negocio. |
| RF-08 | El sistema debe permitir registrar la ubicación del negocio. |
| RF-09 | El sistema debe permitir activar o desactivar temporalmente un negocio. |
| RF-10 | El sistema debe permitir consultar la información pública de un negocio. |

La información del negocio podrá incluir:

- Nombre.
- Descripción.
- Categoría.
- Ubicación.
- Horario de atención.
- Información de contacto.
- Estado del negocio.

Reglas de la gestión de negocios (funcionalidad `specs/002-gestion-negocios/`):

- Un usuario con rol Negocio/Vendedor tiene como máximo un negocio.
- Solo el nombre es obligatorio; la categoría y el horario de atención son texto libre.
- Un negocio nuevo queda activo; solo su responsable lo activa o desactiva (RF-09).
- La ubicación (RF-08) es una dirección en texto, opcional.
- La información pública (RF-10) está disponible para cualquier usuario autenticado, incluye el estado (un negocio desactivado sigue siendo consultable) y nunca incluye datos del responsable.

---

## 3.4 Gestión de productos

| ID | Requisito funcional |
|---|---|
| RF-11 | El sistema debe permitir al negocio registrar productos. |
| RF-12 | El sistema debe permitir actualizar la información de un producto. |
| RF-13 | El sistema debe permitir activar o desactivar productos. |
| RF-14 | El sistema debe permitir establecer el precio de un producto. |
| RF-15 | El sistema debe permitir asociar productos con categorías. |
| RF-16 | El sistema debe permitir registrar información descriptiva del producto. |
| RF-17 | El sistema debe permitir publicar productos en el catálogo del negocio. |

Reglas de la gestión de productos (funcionalidad `specs/003-gestion-productos/`):

- Solo el responsable de un negocio (rol Negocio/Vendedor) registra y gestiona los productos de su negocio; un producto ajeno o inexistente se rechaza por igual.
- Solo el nombre es obligatorio; la descripción es opcional (RF-16) y la categoría es **una** de la lista predefinida por el sistema (RF-15); su gestión queda fuera de alcance.
- El precio (RF-14) es opcional al registrar y obligatorio para publicar; es mayor que cero, con hasta 2 decimales.
- Un producto nuevo queda activo y no publicado. La actividad (RF-13) y la publicación (RF-17) son independientes; existe la acción de despublicar.
- La consulta del catálogo por los Clientes (RF-18 en adelante) no forma parte de esta funcionalidad.

---

## 3.5 Catálogo y búsqueda

| ID | Requisito funcional |
|---|---|
| RF-18 | El sistema debe permitir consultar los catálogos de los negocios. |
| RF-19 | El sistema debe permitir buscar productos. |
| RF-20 | El sistema debe permitir filtrar productos por categoría. |
| RF-21 | El sistema debe permitir consultar el detalle de un producto. |
| RF-22 | El sistema debe mostrar la disponibilidad del producto según su inventario. |
| RF-23 | El sistema debe permitir consultar el negocio que ofrece un producto. |

---

## 3.6 Gestión de inventario

El inventario constituye uno de los componentes principales del sistema,
debido a que debe mantenerse consistente con las operaciones de compra.

| ID | Requisito funcional |
|---|---|
| RF-24 | El sistema debe permitir al negocio consultar el stock de sus productos. |
| RF-25 | El sistema debe permitir registrar existencias de productos. |
| RF-26 | El sistema debe permitir actualizar las cantidades disponibles. |
| RF-27 | El sistema debe registrar los movimientos que afecten al inventario. |
| RF-28 | El sistema debe actualizar el inventario cuando se confirme una compra. |
| RF-29 | El sistema debe impedir confirmar una compra cuando no exista stock suficiente. |
| RF-30 | El sistema debe mantener la consistencia del inventario ante operaciones simultáneas. |

### Control de sobreventa

El sistema deberá controlar situaciones en las que varios clientes intenten
comprar simultáneamente las últimas unidades disponibles.

```text
                 STOCK DISPONIBLE
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
          Cliente A           Cliente B
          solicita 2          solicita 2
              │                   │
              └─────────┬─────────┘
                        ▼
                CONTROL DE STOCK
                        │
                 ┌──────┴──────┐
                 ▼             ▼
             Disponible     No disponible
                 │
                 ▼
          Confirmar compra
```

---

## 3.7 Gestión del carrito

El carrito constituye una etapa previa a la generación del pedido y puede
contener productos de diferentes negocios.

| ID | Requisito funcional |
|---|---|
| RF-31 | El sistema debe permitir al cliente agregar productos al carrito. |
| RF-32 | El sistema debe validar que el producto esté publicado y activo antes de agregarlo al carrito. |
| RF-33 | El sistema debe permitir al cliente modificar la cantidad de un producto en el carrito. |
| RF-34 | El sistema debe permitir al cliente eliminar productos del carrito. |
| RF-35 | El sistema debe permitir al cliente consultar el contenido de su carrito. |
| RF-36 | El sistema debe mantener, para cada producto del carrito, la relación con el negocio que lo ofrece. |
| RF-37 | El sistema debe permitir que el carrito contenga productos de diferentes negocios. |
| RF-38 | El sistema debe preparar, a partir del carrito, la información de productos, cantidades y negocios necesaria para generar el pedido. |
| RF-39 | El sistema debe impedir que un cliente consulte o modifique el carrito de otro cliente. |

---

## 3.8 Gestión de pedidos multivendedor

Un pedido general representa la compra del cliente y se divide en
subpedidos asociados a cada negocio, según lo definido en ADR-007.

| ID | Requisito funcional |
|---|---|
| RF-40 | El sistema debe permitir crear un pedido general a partir del contenido del carrito cuando el cliente confirma la compra. |
| RF-41 | El sistema debe asociar cada pedido con el cliente que lo realizó. |
| RF-42 | El sistema debe registrar los productos, las cantidades y los negocios incluidos en el pedido. |
| RF-43 | El sistema debe dividir el pedido general en subpedidos, uno por cada negocio involucrado, cuando intervienen varios negocios. |
| RF-44 | El sistema debe asociar cada subpedido a un único negocio e incluir en él solamente los productos de ese negocio. |
| RF-45 | El sistema debe validar la disponibilidad de los productos de cada subpedido antes de confirmar el pedido, de acuerdo con RF-28, RF-29 y RF-30. |
| RF-46 | El sistema debe permitir al cliente seleccionar la modalidad de recepción del pedido: recojo en el local o delivery. |
| RF-47 | El sistema debe permitir al cliente consultar sus pedidos y el estado de cada uno. |
| RF-48 | El sistema debe permitir al cliente consultar el historial de sus pedidos. |
| RF-49 | El sistema debe permitir a un negocio consultar y gestionar únicamente los subpedidos que le corresponden. |
| RF-50 | El sistema debe mantener el estado del pedido general y el estado de cada subpedido, y reflejar en el pedido general el avance de sus subpedidos. |
| RF-51 | El sistema debe relacionar cada pedido con su pago e impedir que el pedido continúe cuando el pago no ha sido aprobado. |
| RF-52 | El sistema debe dejar los subpedidos preparados para recojo o delivery según la modalidad seleccionada. |
| RF-53 | El sistema debe permitir al cliente cancelar un pedido cuando corresponda. |

---

## 3.9 Gestión de pagos

El procesamiento del pago se realiza mediante un servicio externo, según
lo definido en ADR-004.

| ID | Requisito funcional |
|---|---|
| RF-54 | El sistema debe permitir iniciar una operación de pago asociada a un pedido. |
| RF-55 | El sistema debe relacionar cada operación de pago con el pedido correspondiente. |
| RF-56 | El sistema debe permitir que el pedido continúe cuando el resultado del pago es aprobado. |
| RF-57 | El sistema debe impedir que el pedido continúe cuando el resultado del pago es rechazado. |
| RF-58 | El sistema debe mantener el pedido en espera cuando el resultado del pago es pendiente. |
| RF-59 | El sistema debe impedir que un pago sea considerado aprobado cuando se produce un error de comunicación con el servicio de pagos, e informar al cliente. |
| RF-60 | El sistema debe permitir cancelar una operación de pago antes de que se complete. |
| RF-61 | El sistema debe registrar el resultado de cada operación de pago. |
| RF-62 | El sistema debe permitir actualizar el estado de un pago cuando se reciba una confirmación posterior del resultado y reflejarlo en el pedido asociado. |
| RF-63 | El sistema debe permitir al cliente consultar el estado del pago de sus pedidos. |
| RF-64 | El sistema debe proteger la información sensible asociada a los pagos frente a accesos no autorizados. |

---

## 3.10 Recojo en el local

| ID | Requisito funcional |
|---|---|
| RF-65 | El sistema debe permitir al cliente seleccionar el recojo en el local como modalidad de recepción. |
| RF-66 | El sistema debe registrar que el pedido o subpedido tiene como modalidad el recojo en el local. |
| RF-67 | El sistema debe permitir al cliente consultar la información necesaria para recoger su pedido, como el negocio, su ubicación y su horario de atención. |
| RF-68 | El sistema debe permitir al negocio indicar que un subpedido está preparado para ser recogido. |
| RF-69 | El sistema debe permitir registrar que el pedido ha sido recogido. |
| RF-70 | El sistema debe impedir el recojo de un pedido cuyo pago no ha sido aprobado. |
| RF-71 | El sistema debe reflejar el estado del recojo en el seguimiento del pedido. |

---

## 3.11 Delivery

La gestión de entregas sigue lo definido en ADR-008.

| ID | Requisito funcional |
|---|---|
| RF-72 | El sistema debe permitir al cliente solicitar delivery como modalidad de recepción. |
| RF-73 | El sistema debe registrar la dirección de entrega cuando se selecciona delivery. |
| RF-74 | El sistema debe generar una entrega asociada al pedido cuando este ha sido preparado y se ha seleccionado delivery. |
| RF-75 | El sistema debe mantener la relación entre la entrega, el pedido y los subpedidos correspondientes. |
| RF-76 | El sistema debe permitir asignar un repartidor a una entrega. |
| RF-77 | El sistema debe impedir que una entrega se ejecute sin un repartidor asignado. |
| RF-78 | El sistema debe permitir al repartidor consultar las entregas pendientes que le correspondan. |
| RF-79 | El sistema debe impedir que un repartidor consulte o modifique entregas que no le han sido asignadas. |
| RF-80 | El sistema debe permitir al repartidor actualizar el estado de la entrega: listo para entrega, en entrega y entregado. |
| RF-81 | El sistema debe permitir confirmar la entrega del pedido al cliente. |
| RF-82 | El sistema debe registrar el resultado de la entrega. |
| RF-83 | El sistema debe reflejar el estado de la entrega en el seguimiento del pedido. |

---

## 3.12 Notificaciones

Las notificaciones se envían mediante un servicio externo, según lo
definido en la arquitectura del sistema.

| ID | Requisito funcional |
|---|---|
| RF-84 | El sistema debe notificar al cliente cuando cambie el estado de su pedido. |
| RF-85 | El sistema debe notificar al cliente el resultado de la operación de pago. |
| RF-86 | El sistema debe notificar al negocio cuando reciba un subpedido. |
| RF-87 | El sistema debe notificar al repartidor cuando se le asigne una entrega. |
| RF-88 | El sistema debe notificar al cliente la actualización del estado de la entrega y su confirmación. |
| RF-89 | El sistema debe impedir que un fallo en el envío de una notificación impida completar la operación que la originó. |

---

## 3.13 Administración

| ID | Requisito funcional |
|---|---|
| RF-90 | El sistema debe permitir al administrador consultar los negocios registrados. |
| RF-91 | El sistema debe permitir al administrador activar o desactivar negocios. |
| RF-92 | El sistema debe permitir al administrador consultar los usuarios registrados y sus roles. |
| RF-93 | El sistema debe permitir al administrador asignar y modificar los roles de los usuarios. |
| RF-94 | El sistema debe permitir al administrador consultar los pedidos de la plataforma. |
| RF-95 | El sistema debe permitir al administrador consultar las entregas de la plataforma. |
| RF-96 | El sistema debe impedir que usuarios sin el rol de administrador accedan a las funciones de administración. |

Restricciones de la asignación de roles (RF-93, ADR-006): un administrador
no puede cambiar su propio rol y siempre debe existir al menos un
administrador. El primer administrador se crea mediante un mecanismo inicial
controlado, no por el registro público.

---

## 3.14 Auditoría

| ID | Requisito funcional |
|---|---|
| RF-97 | El sistema debe registrar las operaciones relevantes sobre pedidos, pagos, inventario y entregas. |
| RF-98 | El sistema debe registrar el usuario responsable de cada operación cuando corresponda. |
| RF-99 | El sistema debe registrar la fecha y hora de cada operación auditada. |
| RF-100 | El sistema debe permitir relacionar el pedido, el pago, la actualización de inventario, el movimiento de inventario y la entrega correspondientes a una misma compra. |
| RF-101 | El sistema debe permitir al administrador consultar los registros de auditoría. |

---

## 3.15 Aspectos pendientes de definición

Los siguientes aspectos no están suficientemente definidos en la
documentación existente y deberán resolverse antes de su implementación:

- **Reservas:** la propuesta y el SDD mencionan "reservas o compras", pero
  los ADR se centran en el flujo de compra. No se han especificado
  requisitos de reserva hasta definir su alcance y reglas.
- **Estados del pedido y de los subpedidos:** ADR-007 no define los
  estados concretos.
- **Cancelación de pedidos:** no se define cuándo corresponde cancelar un
  pedido ni su efecto sobre el pago y el inventario (RF-53).
- **Asignación de repartidores:** no se define qué actor asigna al
  repartidor ni con qué criterio (RF-76).
- **Entrega y subpedidos:** no se define si se genera una entrega por
  pedido o una por subpedido (RF-74 y RF-75).
- **Confirmación de recojo:** no se define qué actor registra que el
  pedido fue recogido (RF-69).
- **Notificaciones:** no se definen los eventos que deben notificarse ni
  los canales; los RF-84 a RF-88 recogen los eventos principales del flujo.
- **Administración:** el alcance de las funciones administrativas se
  limita a lo respaldado por los actores y la arquitectura; podrá
  ampliarse.
