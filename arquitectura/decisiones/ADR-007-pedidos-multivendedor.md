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