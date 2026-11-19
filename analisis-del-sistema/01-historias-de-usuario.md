# 01. Historias de usuario

## 1. Introducción

Las historias de usuario representan las necesidades de los actores del
Marketplace Multivendedor desde su propio punto de vista: qué desean
hacer con el sistema y para qué.

Este documento deriva las historias a partir de los requisitos
funcionales RF-01 a RF-101 definidos en
`requisitos/03-requisitos-funcionales.md`, de los actores y casos de uso
definidos en `requisitos/02-actores-y-casos-de-uso.md` y de la
arquitectura documentada en el SDD y en los ADR.

Las historias sirven como base para verificar que los requisitos
funcionales cubren las necesidades de los actores y como punto de partida
para las especificaciones posteriores (SDD).

Los actores considerados son:

- Cliente.
- Negocio/Vendedor.
- Repartidor.
- Administrador.
- Usuario: cualquiera de los actores anteriores, cuando la historia
  aplica a todos ellos.

Los aspectos que no están suficientemente definidos en la documentación
se marcan como **Pendiente de definición** y se resumen en la sección 5.

---

## 2. Historias de usuario

### 2.1 Usuarios y autenticación

### HU-01 — Registrar un usuario

**Como:** Usuario

**Quiero:** registrarme en la plataforma

**Para:** poder utilizar las funcionalidades que corresponden a mi rol

### Criterios de aceptación

- CA-01: Un usuario nuevo puede registrarse en el sistema (RF-01).
- CA-02: Una vez registrado, el usuario puede iniciar sesión (RF-01, RF-02).
- CA-03: El usuario que se registra por cuenta propia recibe el rol
  Cliente y no puede elegir otro rol en el registro (RF-01, RF-04).
- CA-04: El sistema rechaza el registro con un correo electrónico ya
  existente o con datos inválidos (RF-01).

### HU-02 — Iniciar y cerrar sesión

**Como:** Usuario

**Quiero:** iniciar y cerrar sesión

**Para:** acceder de forma segura a la plataforma y finalizar mi acceso

### Criterios de aceptación

- CA-01: El usuario registrado puede iniciar sesión (RF-02).
- CA-02: El usuario con sesión iniciada puede cerrarla (RF-02).
- CA-03: Las funcionalidades protegidas no están disponibles para un
  usuario que no ha iniciado sesión (RF-05).
- CA-04: La sesión vence tras un periodo de inactividad y el usuario
  debe iniciar sesión nuevamente (RF-02).
- CA-05: Tras varios intentos fallidos consecutivos de inicio de sesión,
  el acceso se bloquea temporalmente de forma automática (RF-02).

### HU-03 — Gestionar el perfil

**Como:** Usuario

**Quiero:** gestionar la información básica de mi perfil

**Para:** mantener mis datos actualizados

### Criterios de aceptación

- CA-01: El usuario puede consultar la información básica de su perfil
  (RF-03).
- CA-02: El usuario puede modificar la información básica de su perfil
  (RF-03).

### HU-04 — Acceder según el rol asignado

**Como:** Usuario

**Quiero:** que el sistema me asigne un rol y limite mi acceso a las
funcionalidades de ese rol

**Para:** utilizar únicamente las funcionalidades que corresponden a mis
responsabilidades

### Criterios de aceptación

- CA-01: Cada usuario tiene un rol asignado: Cliente, Negocio/Vendedor,
  Repartidor o Administrador (RF-04).
- CA-02: El sistema permite el acceso a una funcionalidad solo si el rol
  del usuario la admite (RF-05).
- CA-03: El sistema rechaza el acceso a funcionalidades que no
  corresponden al rol del usuario (RF-05).
- CA-04: Solo un administrador puede asignar o modificar los roles
  Negocio/Vendedor, Repartidor y Administrador (RF-04, RF-93).
- CA-05: Un administrador no puede cambiar su propio rol y siempre existe
  al menos un administrador (RF-04, RF-93).

### 2.2 Negocios

### HU-05 — Registrar un negocio

**Como:** Negocio/Vendedor

**Quiero:** registrar mi negocio en la plataforma

**Para:** ofrecer mis productos a los clientes

### Criterios de aceptación

- CA-01: El sistema permite registrar un negocio (RF-06).
- CA-02: El negocio registrado queda asociado al usuario que lo registró
  (RF-06, RF-04).
- CA-03: Un usuario puede tener como máximo un negocio (RF-06).
- CA-04: El negocio queda activo al registrarse (RF-06, RF-09).

### HU-06 — Actualizar la información y la ubicación del negocio

**Como:** Negocio/Vendedor

**Quiero:** actualizar la información de mi negocio y registrar su
ubicación

**Para:** que los clientes dispongan de datos correctos

### Criterios de aceptación

- CA-01: El negocio puede actualizar su información (RF-07).
- CA-02: El negocio puede registrar su ubicación (RF-08).
- CA-03: Un negocio no puede modificar la información de otro negocio
  (RF-05).
- CA-04: La ubicación del negocio es una dirección en texto (RF-08).

### HU-07 — Activar o desactivar temporalmente el negocio

**Como:** Negocio/Vendedor

**Quiero:** activar o desactivar temporalmente mi negocio

**Para:** controlar cuándo está disponible para los clientes

### Criterios de aceptación

- CA-01: El negocio puede cambiar su estado entre activo y desactivado
  (RF-09).
- CA-02: El estado del negocio es consultable como parte de su
  información (RF-09, RF-10).
- CA-03: Un negocio desactivado sigue siendo consultable y muestra su
  estado (RF-09, RF-10).

### HU-08 — Consultar la información pública de un negocio

**Como:** Cliente

**Quiero:** consultar la información pública de un negocio

**Para:** decidir si deseo comprar en él

### Criterios de aceptación

- CA-01: El cliente puede consultar la información pública de un negocio
  (RF-10).
- CA-02: La información incluye su ubicación cuando ha sido registrada
  (RF-08, RF-10).
- CA-03: La información pública no incluye datos del usuario responsable
  del negocio (RF-10).

### 2.3 Productos

### HU-09 — Registrar productos

**Como:** Negocio/Vendedor

**Quiero:** registrar productos con su información descriptiva y su
categoría

**Para:** disponer de ellos para su publicación

### Criterios de aceptación

- CA-01: El negocio puede registrar un producto (RF-11).
- CA-02: El negocio puede registrar la información descriptiva del
  producto (RF-16).
- CA-03: El negocio puede asociar el producto con una categoría (RF-15).

### HU-10 — Actualizar productos y su precio

**Como:** Negocio/Vendedor

**Quiero:** actualizar la información y el precio de mis productos

**Para:** mantener el catálogo correcto

### Criterios de aceptación

- CA-01: El negocio puede actualizar la información de un producto
  (RF-12).
- CA-02: El negocio puede establecer el precio de un producto (RF-14).
- CA-03: El negocio solo puede actualizar sus propios productos (RF-05).

### HU-11 — Activar o desactivar productos

**Como:** Negocio/Vendedor

**Quiero:** activar o desactivar productos

**Para:** controlar qué productos pueden ser seleccionados

### Criterios de aceptación

- CA-01: El negocio puede activar o desactivar un producto (RF-13).
- CA-02: Un producto desactivado no puede agregarse al carrito (RF-13,
  RF-32).

> **Estado de implementación (funcionalidad 003):** el estado del producto (activo o
> desactivado) está implementado y es consultable por el responsable (CA-01). CA-02 depende
> del módulo Carrito (RF-32), todavía **PLANIFICADO**: lo que la funcionalidad 003 garantiza es que
> el estado exista y esté disponible para que Carrito aplique la restricción.

### HU-12 — Publicar productos en el catálogo

**Como:** Negocio/Vendedor

**Quiero:** publicar mis productos en el catálogo de mi negocio

**Para:** que los clientes puedan consultarlos

### Criterios de aceptación

- CA-01: El negocio puede publicar un producto en su catálogo (RF-17).
- CA-02: Los productos publicados pueden ser consultados por los clientes
  (RF-17, RF-18).

> **Estado de implementación (funcionalidad 003):** publicar y despublicar productos (CA-01)
> está implementado; un producto solo se publica si tiene precio. CA-02 depende de la consulta
> del catálogo por los Clientes (RF-18), módulo Catálogo todavía **PLANIFICADO**: la funcionalidad 003
> garantiza el estado de publicación sobre el que ese módulo se apoyará.

### 2.4 Catálogo y búsqueda

### HU-13 — Consultar catálogos y negocios de los productos

**Como:** Cliente

**Quiero:** consultar los catálogos de los negocios y saber qué negocio
ofrece cada producto

**Para:** conocer la oferta disponible

### Criterios de aceptación

- CA-01: El cliente puede consultar el catálogo de un negocio (RF-18).
- CA-02: El cliente puede consultar el negocio que ofrece un producto
  (RF-23).

### HU-14 — Buscar y filtrar productos

**Como:** Cliente

**Quiero:** buscar productos y filtrarlos por categoría

**Para:** encontrar rápidamente lo que necesito

### Criterios de aceptación

- CA-01: El cliente puede buscar productos (RF-19).
- CA-02: El cliente puede filtrar productos por categoría (RF-20).

### HU-15 — Consultar el detalle y la disponibilidad de un producto

**Como:** Cliente

**Quiero:** consultar el detalle de un producto y su disponibilidad

**Para:** decidir si lo agrego a mi carrito

### Criterios de aceptación

- CA-01: El cliente puede consultar el detalle de un producto (RF-21).
- CA-02: El sistema muestra la disponibilidad del producto según su
  inventario (RF-22).

### 2.5 Inventario

### HU-16 — Consultar el stock

**Como:** Negocio/Vendedor

**Quiero:** consultar el stock de mis productos

**Para:** conocer sus existencias

### Criterios de aceptación

- CA-01: El negocio puede consultar el stock de sus productos (RF-24).
- CA-02: El negocio no puede consultar el stock de productos de otro
  negocio (RF-05).

### HU-17 — Registrar y actualizar existencias

**Como:** Negocio/Vendedor

**Quiero:** registrar existencias y actualizar las cantidades disponibles

**Para:** mantener el inventario acorde con mis existencias reales

### Criterios de aceptación

- CA-01: El negocio puede registrar existencias de sus productos
  (RF-25).
- CA-02: El negocio puede actualizar las cantidades disponibles (RF-26).

### HU-18 — Registrar los movimientos del inventario

**Como:** Negocio/Vendedor

**Quiero:** que el sistema registre los movimientos que afectan al
inventario

**Para:** conocer el origen de cada cambio en el stock

### Criterios de aceptación

- CA-01: Cada cambio en el inventario genera un movimiento registrado
  (RF-27).
- CA-02: El movimiento puede relacionarse con la operación que lo
  originó (RF-27, RF-100).

### HU-19 — Actualizar el inventario al confirmar una compra

**Como:** Negocio/Vendedor

**Quiero:** que el inventario se actualice cuando se confirma una compra

**Para:** que el stock refleje las unidades vendidas

### Criterios de aceptación

- CA-01: Al confirmarse una compra, el sistema actualiza el inventario
  de los productos comprados (RF-28).
- CA-02: La actualización genera el registro de movimiento
  correspondiente (RF-27, RF-28).

### HU-20 — Impedir compras sin stock suficiente

**Como:** Cliente

**Quiero:** que el sistema no confirme una compra sin stock suficiente

**Para:** no adquirir productos que no pueden entregarse

### Criterios de aceptación

- CA-01: Si el stock es insuficiente, el sistema no confirma la compra
  (RF-29).
- CA-02: Si el stock es suficiente, la compra puede confirmarse (RF-29).

### HU-21 — Mantener la consistencia del inventario ante compras simultáneas

**Como:** Negocio/Vendedor

**Quiero:** que el sistema mantenga consistente el inventario cuando varios
clientes compren simultáneamente

**Para:** evitar la sobreventa de mis productos

### Criterios de aceptación

- CA-01: Si dos clientes solicitan simultáneamente más unidades de las
  disponibles, el sistema no confirma ambas compras (RF-30).
- CA-02: Tras las operaciones simultáneas, el stock no queda con valores
  inconsistentes (RF-30).

### 2.6 Carrito

### HU-22 — Agregar productos al carrito

**Como:** Cliente

**Quiero:** agregar productos al carrito

**Para:** reunir los productos que deseo comprar

### Criterios de aceptación

- CA-01: El cliente puede agregar un producto al carrito (RF-31).
- CA-02: El sistema no permite agregar un producto que no esté publicado
  y activo (RF-32).

### HU-23 — Modificar cantidades y eliminar productos del carrito

**Como:** Cliente

**Quiero:** modificar la cantidad de los productos y eliminarlos del
carrito

**Para:** ajustar mi compra antes de confirmarla

### Criterios de aceptación

- CA-01: El cliente puede modificar la cantidad de un producto del
  carrito (RF-33).
- CA-02: El cliente puede eliminar un producto del carrito (RF-34).

### HU-24 — Consultar el carrito

**Como:** Cliente

**Quiero:** consultar el contenido de mi carrito

**Para:** revisar mi selección antes de comprar

### Criterios de aceptación

- CA-01: El cliente puede consultar el contenido de su carrito (RF-35).
- CA-02: Un cliente no puede consultar ni modificar el carrito de otro
  cliente (RF-39).

### HU-25 — Comprar productos de diferentes negocios en un mismo carrito

**Como:** Cliente

**Quiero:** incluir en un mismo carrito productos de diferentes negocios

**Para:** realizar una sola compra

### Criterios de aceptación

- CA-01: El carrito admite productos de diferentes negocios (RF-37).
- CA-02: Cada producto del carrito mantiene la relación con su negocio
  (RF-36).
- CA-03: El sistema dispone de los productos, cantidades y negocios
  necesarios para generar el pedido (RF-38).

### 2.7 Pedidos multivendedor

### HU-26 — Crear el pedido general

**Como:** Cliente

**Quiero:** confirmar mi compra y generar un pedido

**Para:** que mi selección quede registrada como una compra

### Criterios de aceptación

- CA-01: Al confirmar la compra se crea un pedido general a partir del
  carrito (RF-40).
- CA-02: El pedido queda asociado al cliente (RF-41).
- CA-03: El pedido registra los productos, cantidades y negocios
  incluidos (RF-42).

### HU-27 — Dividir el pedido en subpedidos por negocio

**Como:** Negocio/Vendedor

**Quiero:** recibir un subpedido con los productos que me corresponden

**Para:** gestionar solo la parte de la compra de mi negocio

### Criterios de aceptación

- CA-01: Cuando intervienen varios negocios, el pedido general se divide
  en un subpedido por negocio (RF-43).
- CA-02: Cada subpedido está asociado a un único negocio (RF-44).
- CA-03: Cada subpedido incluye solo los productos de su negocio
  (RF-44).

### HU-28 — Validar la disponibilidad al confirmar el pedido

**Como:** Cliente

**Quiero:** que el sistema valide la disponibilidad antes de confirmar mi
pedido

**Para:** tener certeza de que los productos están disponibles

### Criterios de aceptación

- CA-01: Antes de confirmar el pedido se valida la disponibilidad de los
  productos de cada subpedido (RF-45).
- CA-02: Si algún producto no tiene disponibilidad suficiente, el pedido
  no se confirma (RF-29, RF-45).

### HU-29 — Seleccionar la modalidad de recepción

**Como:** Cliente

**Quiero:** seleccionar si recojo mi pedido en el local o lo recibo por
delivery

**Para:** recibir mis productos de la forma que prefiero

### Criterios de aceptación

- CA-01: El cliente puede elegir entre recojo en el local y delivery
  (RF-46).
- CA-02: La modalidad elegida queda registrada en el pedido (RF-46,
  RF-66).

### HU-30 — Consultar pedidos e historial

**Como:** Cliente

**Quiero:** consultar mis pedidos, su estado y mi historial

**Para:** hacer seguimiento de mis compras

### Criterios de aceptación

- CA-01: El cliente puede consultar sus pedidos y el estado de cada uno
  (RF-47).
- CA-02: El cliente puede consultar el historial de sus pedidos (RF-48).
- CA-03: El cliente solo accede a sus propios pedidos (RF-05).

### HU-31 — Gestionar los subpedidos del negocio

**Como:** Negocio/Vendedor

**Quiero:** consultar y gestionar los subpedidos de mi negocio

**Para:** atender los pedidos recibidos

### Criterios de aceptación

- CA-01: El negocio puede consultar y gestionar los subpedidos que le
  corresponden (RF-49).
- CA-02: El negocio no puede acceder a subpedidos de otros negocios
  (RF-49).

### HU-32 — Hacer seguimiento del estado del pedido y de los subpedidos

**Como:** Cliente

**Quiero:** conocer el avance de mi pedido general y de sus subpedidos

**Para:** saber en qué situación se encuentra mi compra

### Criterios de aceptación

- CA-01: El sistema mantiene el estado del pedido general y el de cada
  subpedido (RF-50).
- CA-02: El estado del pedido general refleja el avance de sus subpedidos
  (RF-50).
- CA-03: Los estados concretos del pedido y de los subpedidos son
  **Pendiente de definición**.

### HU-33 — Relacionar el pedido con el pago y prepararlo para recojo o delivery

**Como:** Cliente

**Quiero:** que mi pedido continúe solo cuando el pago esté aprobado y se
prepare para la modalidad elegida

**Para:** recibir mis productos una vez pagados

### Criterios de aceptación

- CA-01: Cada pedido está relacionado con su pago (RF-51).
- CA-02: Si el pago no ha sido aprobado, el pedido no continúa (RF-51).
- CA-03: Los subpedidos quedan preparados para recojo o delivery según la
  modalidad seleccionada (RF-52).

### HU-34 — Cancelar un pedido

**Como:** Cliente

**Quiero:** cancelar un pedido cuando corresponda

**Para:** no continuar con una compra que ya no deseo

### Criterios de aceptación

- CA-01: El cliente puede cancelar un pedido cuando corresponda (RF-53).
- CA-02: Las condiciones en las que corresponde cancelar y sus efectos
  sobre el pago y el inventario son **Pendiente de definición**.

### 2.8 Pagos

### HU-35 — Iniciar el pago de un pedido

**Como:** Cliente

**Quiero:** iniciar el pago de mi pedido

**Para:** completar mi compra

### Criterios de aceptación

- CA-01: El cliente puede iniciar una operación de pago asociada a un
  pedido (RF-54).
- CA-02: La operación de pago queda relacionada con el pedido
  correspondiente (RF-55).

### HU-36 — Continuar o detener el pedido según el resultado del pago

**Como:** Cliente

**Quiero:** que mi pedido continúe si el pago es aprobado y se detenga si
es rechazado

**Para:** conocer claramente el resultado de mi pago

### Criterios de aceptación

- CA-01: Si el pago es aprobado, el pedido puede continuar (RF-56).
- CA-02: Si el pago es rechazado, el pedido no continúa (RF-57).

### HU-37 — Gestionar pagos pendientes y errores de comunicación

**Como:** Cliente

**Quiero:** que el sistema maneje correctamente los pagos pendientes y los
errores de comunicación

**Para:** no perder ni duplicar mi compra por un problema del pago

### Criterios de aceptación

- CA-01: Si el pago queda pendiente, el pedido permanece en espera
  (RF-58).
- CA-02: Si hay un error de comunicación, el pago no se considera
  aprobado (RF-59).
- CA-03: En caso de error de comunicación, el sistema informa al cliente
  (RF-59).

### HU-38 — Cancelar una operación de pago

**Como:** Cliente

**Quiero:** cancelar una operación de pago antes de que se complete

**Para:** desistir del pago si lo decido

### Criterios de aceptación

- CA-01: El cliente puede cancelar una operación de pago que aún no se ha
  completado (RF-60).
- CA-02: Una operación de pago cancelada no permite que el pedido
  continúe (RF-51, RF-60).

### HU-39 — Registrar el resultado y actualizarlo posteriormente

**Como:** Cliente

**Quiero:** que el sistema registre el resultado de mi pago y lo actualice
cuando se confirme posteriormente

**Para:** que mi pedido refleje el estado real del pago

### Criterios de aceptación

- CA-01: El sistema registra el resultado de cada operación de pago
  (RF-61).
- CA-02: Cuando se recibe una confirmación posterior, el estado del pago
  se actualiza (RF-62).
- CA-03: La actualización del pago se refleja en el pedido asociado
  (RF-62).

### HU-40 — Consultar el estado del pago

**Como:** Cliente

**Quiero:** consultar el estado del pago de mis pedidos

**Para:** saber si mi pago fue aceptado

### Criterios de aceptación

- CA-01: El cliente puede consultar el estado del pago de sus pedidos
  (RF-63).
- CA-02: El cliente no puede consultar el pago de pedidos de otros
  clientes (RF-05).

### HU-41 — Proteger la información sensible de los pagos

**Como:** Cliente

**Quiero:** que mi información de pago esté protegida

**Para:** evitar accesos no autorizados

### Criterios de aceptación

- CA-01: Los usuarios sin autorización no pueden acceder a la información
  sensible de pagos (RF-64).

### 2.9 Recojo

### HU-42 — Seleccionar el recojo en el local

**Como:** Cliente

**Quiero:** seleccionar el recojo en el local como modalidad de recepción

**Para:** recoger mis productos directamente en el negocio

### Criterios de aceptación

- CA-01: El cliente puede seleccionar el recojo en el local (RF-65).
- CA-02: El sistema registra que el pedido o subpedido tiene esta
  modalidad (RF-66).

### HU-43 — Consultar la información para el recojo

**Como:** Cliente

**Quiero:** consultar la información necesaria para recoger mi pedido

**Para:** saber dónde y cuándo recogerlo

### Criterios de aceptación

- CA-01: El cliente puede consultar el negocio, su ubicación y su horario
  de atención (RF-67).

### HU-44 — Indicar que un subpedido está preparado para el recojo

**Como:** Negocio/Vendedor

**Quiero:** indicar que un subpedido está preparado para ser recogido

**Para:** que el cliente sepa que puede recogerlo

### Criterios de aceptación

- CA-01: El negocio puede indicar que un subpedido está preparado para
  recojo (RF-68).
- CA-02: El estado queda reflejado en el seguimiento del pedido (RF-71).

### HU-45 — Registrar el recojo del pedido

**Como:** Actor autorizado

**Quiero:** registrar que el pedido ha sido recogido

**Para:** cerrar el proceso de recepción

### Criterios de aceptación

- CA-01: El sistema permite registrar que el pedido ha sido recogido
  (RF-69).
- CA-02: El sistema impide el recojo de un pedido cuyo pago no ha sido
  aprobado (RF-70).
- CA-03: El estado del recojo se refleja en el seguimiento del pedido
  (RF-71).
- CA-04: El actor que registra el recojo es **Pendiente de definición**.

### 2.10 Delivery

### HU-46 — Solicitar delivery e indicar la dirección de entrega

**Como:** Cliente

**Quiero:** solicitar delivery e indicar mi dirección de entrega

**Para:** recibir mi pedido en el lugar que indique

### Criterios de aceptación

- CA-01: El cliente puede solicitar delivery como modalidad de recepción
  (RF-72).
- CA-02: El sistema registra la dirección de entrega (RF-73).

### HU-47 — Generar la entrega asociada al pedido

**Como:** Cliente

**Quiero:** que se genere una entrega asociada a mi pedido

**Para:** que mi compra pueda ser trasladada hasta mí

### Criterios de aceptación

- CA-01: Cuando el pedido está preparado y se seleccionó delivery, el
  sistema genera una entrega asociada al pedido (RF-74).
- CA-02: La entrega mantiene la relación con el pedido y los subpedidos
  correspondientes (RF-75).
- CA-03: Si se genera una entrega por pedido o una por subpedido es
  **Pendiente de definición**.

### HU-48 — Asignar un repartidor a una entrega

**Como:** Actor autorizado para gestionar entregas

**Quiero:** asignar un repartidor a una entrega

**Para:** que la entrega pueda ejecutarse

### Criterios de aceptación

- CA-01: El sistema permite asignar un repartidor a una entrega (RF-76).
- CA-02: El sistema impide que una entrega se ejecute sin repartidor
  asignado (RF-77).
- CA-03: El actor que realiza la asignación y su criterio son **Pendiente
  de definición**.

### HU-49 — Consultar las entregas asignadas

**Como:** Repartidor

**Quiero:** consultar las entregas pendientes que me corresponden

**Para:** saber qué debo entregar

### Criterios de aceptación

- CA-01: El repartidor puede consultar las entregas pendientes que le
  corresponden (RF-78).
- CA-02: El repartidor no puede consultar ni modificar entregas que no le
  han sido asignadas (RF-79).

### HU-50 — Actualizar el estado de la entrega

**Como:** Repartidor

**Quiero:** actualizar el estado de la entrega

**Para:** informar el avance del proceso

### Criterios de aceptación

- CA-01: El repartidor puede actualizar el estado de la entrega entre
  listo para entrega, en entrega y entregado (RF-80).
- CA-02: El estado de la entrega se refleja en el seguimiento del pedido
  (RF-83).

### HU-51 — Confirmar y registrar la entrega

**Como:** Repartidor

**Quiero:** confirmar la entrega del pedido al cliente

**Para:** completar el proceso de entrega

### Criterios de aceptación

- CA-01: El sistema permite confirmar la entrega del pedido al cliente
  (RF-81).
- CA-02: El sistema registra el resultado de la entrega (RF-82).

### 2.11 Notificaciones

### HU-52 — Notificar al cliente sobre su pedido, pago y entrega

**Como:** Cliente

**Quiero:** recibir notificaciones sobre mi pedido, mi pago y mi entrega

**Para:** estar informado sin consultar constantemente

### Criterios de aceptación

- CA-01: El cliente es notificado cuando cambia el estado de su pedido
  (RF-84).
- CA-02: El cliente es notificado del resultado del pago (RF-85).
- CA-03: El cliente es notificado de la actualización del estado de la
  entrega y de su confirmación (RF-88).
- CA-04: Los eventos exactos y los canales de notificación son
  **Pendiente de definición**.

### HU-53 — Notificar al negocio sobre los subpedidos recibidos

**Como:** Negocio/Vendedor

**Quiero:** ser notificado cuando recibo un subpedido

**Para:** atenderlo oportunamente

### Criterios de aceptación

- CA-01: El negocio es notificado cuando recibe un subpedido (RF-86).

### HU-54 — Notificar al repartidor sobre una entrega asignada

**Como:** Repartidor

**Quiero:** ser notificado cuando se me asigna una entrega

**Para:** realizarla oportunamente

### Criterios de aceptación

- CA-01: El repartidor es notificado cuando se le asigna una entrega
  (RF-87).

### HU-55 — Evitar que un fallo de notificación afecte la operación

**Como:** Cliente

**Quiero:** que un fallo al enviar una notificación no impida completar
mi operación

**Para:** que mi compra no dependa de las notificaciones

### Criterios de aceptación

- CA-01: Si falla el envío de una notificación, la operación que la
  originó se completa igualmente (RF-89).

### 2.12 Administración

### HU-56 — Supervisar los negocios

**Como:** Administrador

**Quiero:** consultar los negocios registrados y activarlos o
desactivarlos

**Para:** supervisar el funcionamiento de la plataforma

### Criterios de aceptación

- CA-01: El administrador puede consultar los negocios registrados
  (RF-90).
- CA-02: El administrador puede activar o desactivar negocios (RF-91).

### HU-57 — Gestionar usuarios y roles

**Como:** Administrador

**Quiero:** consultar los usuarios y asignar o modificar sus roles

**Para:** controlar quién accede a cada funcionalidad

### Criterios de aceptación

- CA-01: El administrador puede consultar los usuarios registrados y sus
  roles (RF-92).
- CA-02: El administrador puede asignar y modificar los roles de los
  usuarios (RF-93).
- CA-03: El administrador no puede cambiar su propio rol y el sistema
  mantiene siempre al menos un administrador (RF-93).

### HU-58 — Supervisar pedidos y entregas

**Como:** Administrador

**Quiero:** consultar los pedidos y las entregas de la plataforma

**Para:** supervisar su operación

### Criterios de aceptación

- CA-01: El administrador puede consultar los pedidos de la plataforma
  (RF-94).
- CA-02: El administrador puede consultar las entregas de la plataforma
  (RF-95).

### HU-59 — Restringir las funciones de administración

**Como:** Administrador

**Quiero:** que solo el rol de administrador acceda a las funciones de
administración

**Para:** proteger la plataforma de usos indebidos

### Criterios de aceptación

- CA-01: Un usuario sin el rol de administrador no puede acceder a las
  funciones de administración (RF-96).

### 2.13 Auditoría

### HU-60 — Registrar las operaciones relevantes

**Como:** Administrador

**Quiero:** que el sistema registre las operaciones relevantes con su
responsable y su fecha y hora

**Para:** contar con trazabilidad de lo ocurrido

### Criterios de aceptación

- CA-01: El sistema registra las operaciones relevantes sobre pedidos,
  pagos, inventario y entregas (RF-97).
- CA-02: El registro identifica al usuario responsable cuando
  corresponde (RF-98).
- CA-03: El registro incluye la fecha y hora de la operación (RF-99).

### HU-61 — Relacionar las operaciones de una misma compra

**Como:** Administrador

**Quiero:** relacionar el pedido, el pago, la actualización y el
movimiento de inventario y la entrega de una misma compra

**Para:** reconstruir lo ocurrido en una compra

### Criterios de aceptación

- CA-01: A partir de una compra, el sistema permite relacionar su pedido,
  su pago, la actualización de inventario, el movimiento de inventario y
  su entrega (RF-100).

### HU-62 — Consultar los registros de auditoría

**Como:** Administrador

**Quiero:** consultar los registros de auditoría

**Para:** revisar las operaciones realizadas

### Criterios de aceptación

- CA-01: El administrador puede consultar los registros de auditoría
  (RF-101).
- CA-02: Los usuarios sin el rol de administrador no pueden consultarlos
  (RF-96, RF-101).

---

## 3. Matriz Historia de usuario → Requisitos funcionales

| Historia | Requisitos funcionales |
|---|---|
| HU-01 | RF-01 |
| HU-02 | RF-02 |
| HU-03 | RF-03 |
| HU-04 | RF-04, RF-05, RF-93 |
| HU-05 | RF-06 |
| HU-06 | RF-07, RF-08 |
| HU-07 | RF-09 |
| HU-08 | RF-10 |
| HU-09 | RF-11, RF-15, RF-16 |
| HU-10 | RF-12, RF-14 |
| HU-11 | RF-13 |
| HU-12 | RF-17 |
| HU-13 | RF-18, RF-23 |
| HU-14 | RF-19, RF-20 |
| HU-15 | RF-21, RF-22 |
| HU-16 | RF-24 |
| HU-17 | RF-25, RF-26 |
| HU-18 | RF-27 |
| HU-19 | RF-28 |
| HU-20 | RF-29 |
| HU-21 | RF-30 |
| HU-22 | RF-31, RF-32 |
| HU-23 | RF-33, RF-34 |
| HU-24 | RF-35, RF-39 |
| HU-25 | RF-36, RF-37, RF-38 |
| HU-26 | RF-40, RF-41, RF-42 |
| HU-27 | RF-43, RF-44 |
| HU-28 | RF-45 |
| HU-29 | RF-46 |
| HU-30 | RF-47, RF-48 |
| HU-31 | RF-49 |
| HU-32 | RF-50 |
| HU-33 | RF-51, RF-52 |
| HU-34 | RF-53 |
| HU-35 | RF-54, RF-55 |
| HU-36 | RF-56, RF-57 |
| HU-37 | RF-58, RF-59 |
| HU-38 | RF-60 |
| HU-39 | RF-61, RF-62 |
| HU-40 | RF-63 |
| HU-41 | RF-64 |
| HU-42 | RF-65, RF-66 |
| HU-43 | RF-67 |
| HU-44 | RF-68 |
| HU-45 | RF-69, RF-70, RF-71 |
| HU-46 | RF-72, RF-73 |
| HU-47 | RF-74, RF-75 |
| HU-48 | RF-76, RF-77 |
| HU-49 | RF-78, RF-79 |
| HU-50 | RF-80, RF-83 |
| HU-51 | RF-81, RF-82 |
| HU-52 | RF-84, RF-85, RF-88 |
| HU-53 | RF-86 |
| HU-54 | RF-87 |
| HU-55 | RF-89 |
| HU-56 | RF-90, RF-91 |
| HU-57 | RF-92, RF-93 |
| HU-58 | RF-94, RF-95 |
| HU-59 | RF-96 |
| HU-60 | RF-97, RF-98, RF-99 |
| HU-61 | RF-100 |
| HU-62 | RF-101 |

Cada requisito funcional de RF-01 a RF-101 queda relacionado con al menos
una historia de usuario.

---

## 4. Trazabilidad

Las historias de usuario forman el primer eslabón de la cadena de
trazabilidad del proyecto:

```text
Historia de usuario
        ↓
Requisito funcional
        ↓
Especificación futura
        ↓
Implementación
        ↓
Prueba
```

- Cada historia se relaciona con uno o más requisitos funcionales
  mediante la matriz de la sección 3.
- Cada requisito se detallará posteriormente en una especificación
  (SDD) que respete las decisiones arquitectónicas vigentes.
- La implementación y las pruebas deberán poder relacionarse con las
  historias y sus criterios de aceptación, que constituyen la base para
  verificar que cada necesidad fue cubierta.

---

## 5. Aspectos pendientes de definición

- **Reservas:** la propuesta y el SDD mencionan "reservas o compras", pero
  los ADR se centran en el flujo de compra. No se han creado historias de
  reservas hasta definir su alcance y sus reglas.
- **Estados del pedido y de los subpedidos:** no están definidos en
  ADR-007 (HU-32).
- **Cancelación de pedidos:** condiciones y efectos sobre pago e
  inventario (HU-34).
- **Registro del recojo:** actor que lo registra (HU-45).
- **Entrega por pedido o por subpedido:** no definido (HU-47).
- **Asignación de repartidores:** actor y criterio (HU-48).
- **Notificaciones:** eventos exactos y canales (HU-52).
- **Administración:** el alcance de las funciones administrativas se
  limita a lo respaldado por los documentos existentes.
