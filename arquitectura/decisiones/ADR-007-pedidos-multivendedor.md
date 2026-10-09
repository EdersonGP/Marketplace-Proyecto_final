# ADR-007: Gestión de pedidos multivendedor

## Estado

Aceptada

## Contexto

El Marketplace permitirá que un cliente agregue al mismo carrito productos
ofrecidos por diferentes negocios.

Por ejemplo, un cliente podría seleccionar:

- Producto A del Negocio 1.
- Producto B del Negocio 2.
- Producto C del Negocio 3.

Estos productos forman parte de una misma intención de compra del cliente,
pero cada negocio debe gestionar únicamente los productos que le
corresponden.

Por esta razón, el sistema debe diferenciar entre la compra general
realizada por el cliente y las operaciones específicas que corresponden a
cada negocio.

---

## Problema

Se necesita definir cómo representar y gestionar una compra que contiene
productos pertenecientes a diferentes negocios.

El sistema debe permitir:

- Mantener una referencia a la compra realizada por el cliente.
- Separar los productos según el negocio al que pertenecen.
- Gestionar el inventario de cada negocio de manera independiente.
- Permitir que cada negocio gestione sus propios productos del pedido.
- Mantener el seguimiento general de la compra.
- Coordinar posteriormente el recojo o delivery.

No sería adecuado tratar todos los productos como si pertenecieran a un
único negocio.

---

## Decisión

El sistema utilizará el concepto de **pedido general y subpedidos por
negocio**.

El pedido general representará la operación de compra realizada por el
cliente.

Cada subpedido representará la parte de la compra correspondiente a un
negocio específico.

Conceptualmente:

```text
                         PEDIDO GENERAL
                              │
                ┌─────────────┼─────────────┐
                ▼             ▼             ▼
            SUBPEDIDO A   SUBPEDIDO B   SUBPEDIDO C
                │             │             │
             Negocio A      Negocio B      Negocio C
                │             │             │
            Productos      Productos      Productos
```

Un carrito puede contener productos de diferentes negocios. Al confirmar
la compra se genera un pedido general, que se divide en subpedidos
asociados a cada negocio.

El flujo general del Marketplace es el siguiente:

```text
Cliente
  ↓
Carrito
  ↓
Pedido general
  ↓
División por negocio
  ↓
Subpedidos
  ├── Subpedido → Negocio A
  ├── Subpedido → Negocio B
  └── Subpedido → Negocio C
  ↓
Pago
  ↓
Preparación / recojo
  ↓
Delivery
  ↓
Entrega
```

---

## Modelo conceptual del pedido

- **Pedido general:** representa la compra realizada por el cliente y
  mantiene la referencia a todos sus subpedidos. Permite el seguimiento
  general de la compra.
- **Subpedido:** representa la parte del pedido que corresponde a un único
  negocio.
- **Negocio asociado:** cada subpedido pertenece a un solo negocio, que es
  quien lo gestiona.
- **Productos incluidos:** cada producto del pedido se incluye en el
  subpedido del negocio al que pertenece.
- **Estado del pedido:** refleja la situación de la compra general y se
  determina a partir de la situación de sus subpedidos y del pago.
- **Estado de cada subpedido:** refleja la situación de la parte que
  gestiona cada negocio, de forma independiente de los demás subpedidos.

Los atributos concretos y los estados específicos se definirán durante la
implementación. Los resultados del pago se interpretan según lo definido
en ADR-004.

---

## Flujo del pedido multivendedor

1. El cliente agrega productos al carrito.
2. Los productos pueden pertenecer a diferentes negocios.
3. Al confirmar la compra se valida la disponibilidad de los productos,
   según ADR-003.
4. Se genera el pedido general.
5. El pedido se divide en subpedidos.
6. Cada subpedido queda asociado al negocio al que pertenecen sus
   productos.
7. Se procesa el pago según ADR-004.
8. Los negocios gestionan sus respectivos subpedidos.
9. El proceso continúa hacia el recojo o el delivery.
10. Se actualizan los estados del subpedido y del pedido general hasta
    completar la entrega.

Si la disponibilidad no es suficiente o el pago no se aprueba, el pedido
no continúa.

---

## Consistencia del pedido

La creación y confirmación del pedido se coordina con la validación y la
actualización del inventario definidas en ADR-003.

Un pedido no debe confirmarse si no existe disponibilidad suficiente para
los productos que lo componen. Dado que el inventario es independiente
para cada negocio, la disponibilidad se valida para los productos de cada
subpedido.

El resultado del pago, según ADR-004, determina si el pedido continúa.
Si el pedido no continúa, la disponibilidad comprometida se trata de forma
coherente con ADR-003.

---

## Relación con Clean Architecture

Esta decisión se aplica siguiendo la organización definida en ADR-002:

- El **dominio** contiene las reglas del pedido y del subpedido, y su
  relación con los negocios.
- La **aplicación** coordina los casos de uso, como la confirmación de la
  compra, que involucra al carrito, al inventario y a los pagos.
- La **infraestructura** implementa la persistencia y las integraciones.
- La **presentación** expone las operaciones del pedido a los usuarios.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-05 — Consistencia del inventario**
- **DA-06 — Mantenibilidad**

También contribuye a:

- DA-02 — Rendimiento.
- DA-03 — Seguridad, al permitir que cada negocio acceda solo a sus
  subpedidos.
- DA-07 — Trazabilidad, al relacionar la compra general con las partes
  gestionadas por cada negocio.

---

## Justificación

En un Marketplace multivendedor, una misma compra involucra a varios
negocios independientes. Tratar todos los productos como parte de un único
pedido obligaría a que cada negocio vea y gestione productos que no le
corresponden.

El modelo de pedido general con subpedidos permite que cada negocio
gestione de manera independiente la parte que le corresponde, sin perder
la relación con la compra original del cliente, que conserva un
seguimiento general.

También permite validar el inventario por negocio, aplicar el control de
acceso por pertenencia y coordinar el recojo o el delivery de cada parte
del pedido.

---

## Consecuencias

### Consecuencias positivas

- Permite compras a múltiples negocios.
- Mantiene la relación entre la compra general y los negocios.
- Facilita la gestión independiente de cada subpedido.
- Facilita la trazabilidad.
- Permite evolucionar el flujo posteriormente.

### Consecuencias negativas

- Mayor complejidad que un pedido de un único negocio.
- Requiere coordinar estados.
- Requiere coordinación con inventario y pagos.
- Puede aumentar la complejidad del proceso de entrega.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** el módulo de Pedidos se coordina con los
  módulos de Carrito, Inventario, Pagos, Recojo y Delivery dentro de la
  misma aplicación.
- **ADR-002 — Clean Architecture:** define la ubicación de las reglas del
  pedido y de los casos de uso que lo coordinan.
- **ADR-003 — Consistencia del inventario:** la confirmación del pedido
  depende de la validación y actualización controlada del stock.
- **ADR-004 — Integración de pagos:** el resultado del pago determina si
  el pedido continúa.
- **ADR-005 — Estrategia de caché:** la información de pedidos en proceso
  y el stock en la compra no se resuelven desde la caché.
- **ADR-006 — Autenticación y autorización:** el cliente accede a sus
  pedidos y cada negocio solo a sus propios subpedidos.

---

## Trazabilidad

```text
DA-05 / DA-06
  ↓
ADR-007
  ↓
Pedido general
  ↓
Subpedidos por negocio
  ↓
Inventario + Pago + Delivery
```
