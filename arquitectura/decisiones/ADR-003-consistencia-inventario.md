# ADR-003: Consistencia del inventario

## Estado

Aceptada

## Contexto

El Marketplace permitirá que diferentes clientes consulten y compren
productos ofrecidos por distintos negocios.

Cada negocio tendrá su propio inventario y la disponibilidad de los
productos deberá mantenerse consistente con las operaciones de compra.

El sistema puede recibir solicitudes simultáneas de diferentes clientes
que intenten adquirir las mismas unidades de un producto.

Por este motivo, la actualización del inventario no puede depender
únicamente de la interfaz o de una validación previa del stock.

---

## Problema

Se debe evitar que dos o más operaciones de compra confirmen una cantidad
de productos superior al stock realmente disponible.

Por ejemplo:

```text
Producto A
Stock disponible = 2

Cliente A → solicita 2 unidades
Cliente B → solicita 2 unidades

        ↓

Ambas operaciones consultan el stock
        ↓
        2 unidades disponibles