# ADR-008: Gestión de delivery

## Estado

Aceptada

## Contexto

El Marketplace permitirá que los clientes seleccionen la entrega a
domicilio como una de las modalidades disponibles para recibir sus
productos.

Cuando el cliente seleccione esta modalidad, será necesario gestionar
la información de entrega, la preparación de los productos y la
asignación de un repartidor.

Además, debido a que el Marketplace es multivendedor, una compra puede
contener productos pertenecientes a diferentes negocios.

Por ello, la estrategia de delivery debe considerar la relación entre
el pedido general, los subpedidos y la entrega.

---

## Problema

Se necesita definir cómo se gestionará una entrega a domicilio desde
que el pedido se encuentra preparado hasta que es recibido por el
cliente.

La solución debe permitir:

- Registrar la modalidad de delivery.
- Registrar la dirección de entrega.
- Identificar los pedidos que requieren delivery.
- Asignar un repartidor.
- Permitir al repartidor consultar la información necesaria.
- Actualizar el estado de la entrega.
- Confirmar la entrega al cliente.

También se debe considerar cómo se manejarán los productos provenientes
de diferentes negocios.

---

## Decisión

El sistema utilizará un modelo de **entrega gestionada mediante
repartidores**, donde las entregas serán asignadas a un repartidor
cuando los productos correspondientes se encuentren preparados y estén
disponibles para despacho.

La entrega mantendrá una relación con el pedido correspondiente y
contendrá la información necesaria para realizar el traslado.

Conceptualmente:

```text
                 PEDIDO
                   │
                   ▼
              PREPARACIÓN
                   │
                   ▼
             LISTO PARA
              ENTREGA
                   │
                   ▼
          ASIGNACIÓN REPARTIDOR
                   │
                   ▼
              EN ENTREGA
                   │
                   ▼
                ENTREGADO
```

El flujo funcional completo, desde el pedido general hasta la
confirmación, es el siguiente:

```text
Pedido general
   ↓
Subpedidos
   ↓
Preparación
   ↓
Recojo
   ↓
Asignación de repartidor
   ↓
Entrega
   ↓
Confirmación de entrega
```

La decisión contempla:

- **Creación de la entrega:** cuando el pedido seleccionó la modalidad de
  delivery, se genera una entrega asociada al pedido.
- **Relación con pedido y subpedidos:** la entrega mantiene la relación
  con el pedido general y con los subpedidos que incluye.
- **Asignación de repartidor:** la entrega se asocia a un repartidor antes
  de ejecutarse.
- **Consulta de entregas pendientes:** el sistema permite identificar las
  entregas pendientes de asignación y las que corresponden a cada
  repartidor.
- **Actualización del estado de la entrega:** el repartidor actualiza el
  estado a medida que avanza el proceso.
- **Confirmación de entrega:** se registra la recepción de los productos
  por el cliente.

La decisión es conceptual y no depende de una tecnología específica.

---

## Modelo conceptual de Delivery

- **Entrega:** operación de traslado de los productos de un pedido hasta
  el cliente.
- **Pedido asociado:** la entrega mantiene la relación con el pedido
  general y con sus subpedidos, según ADR-007.
- **Repartidor:** usuario con rol de Repartidor, responsable de ejecutar
  la entrega que se le asigna.
- **Estado de entrega:** refleja el avance del proceso y utiliza los
  estados del flujo definido: listo para entrega, en entrega y entregado.
- **Confirmación de entrega:** registro de que el cliente recibió los
  productos, con el que se completa el proceso.

La información de entrega incluye la modalidad de delivery y la dirección
de entrega. Los atributos concretos se definirán durante la
implementación.

---

## Flujo de Delivery

1. El pedido y sus subpedidos quedan listos para continuar con la
   entrega.
2. Se genera la entrega correspondiente.
3. La entrega queda disponible para asignación.
4. Se asigna un repartidor.
5. El repartidor consulta la entrega asignada.
6. Se realiza el recojo y la preparación correspondientes.
7. El repartidor actualiza el estado de la entrega.
8. Se realiza la entrega al cliente.
9. Se confirma la entrega.
10. El sistema registra el resultado para mantener la trazabilidad.

---

## Asignación de repartidores

Una entrega debe quedar asociada a un repartidor antes de ejecutarse.

El sistema debe permitir que el repartidor consulte las entregas que le
correspondan, y únicamente esas.

La autorización respeta lo definido en ADR-006: el repartidor accede solo
a las entregas asignadas a él y solo puede actualizar su estado.

---

## Relación con Pedidos Multivendedor

Delivery consume el resultado del proceso de pedidos definido en ADR-007:
una entrega se genera a partir de un pedido cuyos subpedidos han sido
gestionados por los negocios.

La entrega mantiene la relación con el pedido y los subpedidos
correspondientes, lo que permite que el seguimiento general de la compra
refleje el avance de la entrega. Esta decisión no modifica el modelo de
pedido general y subpedidos de ADR-007.

---

## Relación con Pagos

Una entrega corresponde a un pedido que ha pasado por el proceso de pago
definido en ADR-004. Un pedido cuyo pago no ha sido aprobado no continúa
hacia la entrega.

Delivery no gestiona pagos ni define nuevos mecanismos de pago.

---

## Relación con Consistencia del inventario

La preparación y el recojo se realizan sobre productos cuyo stock fue
validado y actualizado al confirmar el pedido, según ADR-003.

Delivery no modifica las reglas de consistencia del inventario.

---

## Relación con Clean Architecture

Esta decisión se aplica siguiendo la organización definida en ADR-002:

- La **presentación** expone las operaciones de delivery.
- La **aplicación** coordina los casos de uso, como generar la entrega,
  asignar al repartidor y actualizar el estado.
- El **dominio** contiene las reglas de la entrega y sus invariantes.
- La **infraestructura** implementa la persistencia y los servicios
  externos que se requieran.

Las dependencias mantienen la dirección definida en ADR-002, de modo que
el dominio no depende de la infraestructura.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-04 — Disponibilidad**
- **DA-06 — Mantenibilidad**
- **DA-07 — Trazabilidad**

También contribuye a:

- DA-03 — Seguridad, al restringir al repartidor a sus entregas.
- DA-02 — Rendimiento, al facilitar la consulta de las entregas
  pendientes.

---

## Justificación

La entrega tiene un ciclo de vida propio, distinto al de la compra y al
del pago, y participa un actor específico, el repartidor. Un módulo
separado permite gestionar de forma organizada las entregas, los
repartidores y el seguimiento de las operaciones sin sobrecargar el
módulo de Pedidos.

Mantener la relación con el pedido y los subpedidos permite que la compra
original conserve su seguimiento general aunque la entrega se gestione de
manera independiente.

Además, el flujo definido, de la asignación a la confirmación de entrega,
es suficientemente acotado para implementarse y demostrarse
funcionalmente al finalizar el semestre.

---

## Consecuencias

### Consecuencias positivas

- Permite gestionar las entregas de forma independiente.
- Facilita la asignación de repartidores.
- Facilita el seguimiento del pedido.
- Mejora la trazabilidad.
- Mantiene separadas las responsabilidades.
- Facilita futuras ampliaciones del módulo.

### Consecuencias negativas

- Añade complejidad al flujo general del pedido.
- Requiere coordinar pedidos, subpedidos y entregas.
- Requiere controlar permisos de repartidores.
- Requiere mantener actualizado el estado de las entregas.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** Delivery es uno de los módulos del
  monolito y se coordina con Pedidos y Recojo.
- **ADR-002 — Clean Architecture:** define la organización interna del
  módulo y la dirección de dependencias.
- **ADR-003 — Consistencia del inventario:** la preparación y el recojo
  parten de un inventario ya validado y actualizado.
- **ADR-004 — Integración de pagos:** la entrega solo continúa para
  pedidos con pago aprobado.
- **ADR-005 — Estrategia de caché:** el estado de las entregas en proceso
  no se resuelve desde la caché.
- **ADR-006 — Autenticación y autorización:** el repartidor accede solo
  a las entregas que le corresponden.
- **ADR-007 — Pedidos Multivendedor:** la entrega se genera a partir del
  pedido y mantiene su relación con los subpedidos.

---

## Trazabilidad

```text
DA-04 / DA-06 / DA-07
        ↓
ADR-008
        ↓
Módulo Delivery
        ↓
Entrega
        ↓
Asignación de repartidor
        ↓
Seguimiento
        ↓
Confirmación de entrega
```
