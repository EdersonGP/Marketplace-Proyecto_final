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
        ↓
Ambas operaciones confirman la compra
        ↓
Se comprometen 4 unidades con solo 2 disponibles
```

Este escenario produce una sobreventa: el sistema acepta pedidos que no
puede cumplir, lo que afecta a los clientes, a los negocios y a la
confiabilidad del Marketplace.

---

## Decisión

Las operaciones que confirman una compra y actualizan el inventario se
ejecutarán de manera controlada, de forma que dos operaciones concurrentes
no puedan confirmar más unidades de las realmente disponibles.

La decisión contempla:

- **Validación de disponibilidad:** toda compra verifica en el momento de
  la confirmación que existe stock suficiente.
- **Control de concurrencia:** las operaciones simultáneas sobre el mismo
  inventario se controlan para que no se confirmen sobre una misma
  disponibilidad.
- **Actualización controlada del stock:** la reducción del stock forma
  parte de la misma operación que valida la disponibilidad.
- **Operaciones transaccionales:** la validación, la actualización del
  stock y el registro del movimiento se ejecutan como una unidad que se
  completa íntegramente o no se aplica.
- **Registro del movimiento de inventario:** cada cambio en el stock genera
  un movimiento que permite conocer su origen.
- **Coordinación entre pedidos e inventario:** la creación del pedido y la
  actualización del inventario se coordinan para que el resultado de una
  compra sea consistente en ambos módulos.

La decisión se define de forma conceptual y no depende de una tecnología
específica de base de datos o de un mecanismo concreto de control.

---

## Estrategia de consistencia

Conceptualmente, la confirmación de una compra sigue estos pasos:

1. Verificar la disponibilidad del producto solicitado.
2. Controlar las operaciones concurrentes sobre el mismo inventario.
3. Confirmar la operación únicamente si existe stock suficiente.
4. Actualizar el stock como parte de una operación controlada.
5. Registrar el movimiento de inventario generado.
6. Garantizar que una operación ejecutada parcialmente no deje el sistema
   en un estado inconsistente; si algún paso falla, la operación completa
   no se aplica.

---

## Ejemplo de concurrencia

Con la estrategia definida, el escenario del problema se resuelve de la
siguiente manera:

```text
Producto A
Stock disponible = 2

Cliente A → solicita 2 unidades
Cliente B → solicita 2 unidades

        ↓

Ambas operaciones intentan ejecutarse
        ↓
El control de concurrencia ordena el acceso al inventario
        ↓
Una operación obtiene la disponibilidad necesaria
y confirma la compra
        ↓
Stock disponible = 0
        ↓
La otra operación es rechazada:
no existe stock suficiente
```

No debe ser posible que ambas compras sean confirmadas.

---

## Relación con Clean Architecture

Esta decisión se aplica dentro del módulo de Inventario siguiendo la
organización definida en ADR-002:

- Las reglas de consistencia del inventario pertenecen al **dominio**.
- La **aplicación** coordina el caso de uso de compra o reserva.
- La **infraestructura** implementa los mecanismos de persistencia que
  hacen efectivo el control de la operación.
- El dominio no debe depender directamente de la base de datos.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-05 — Consistencia del inventario**

También contribuye a:

- DA-06 — Mantenibilidad, al mantener las reglas de consistencia
  centralizadas en el dominio.
- DA-07 — Trazabilidad, mediante el registro de los movimientos de
  inventario.
- DA-02 — Rendimiento, ya que el control de concurrencia debe aplicarse
  sin afectar innecesariamente el tiempo de respuesta.

---

## Justificación

En un Marketplace multivendedor, el inventario es la referencia que
determina qué puede venderse. Una disponibilidad incorrecta genera pedidos
que no pueden cumplirse, afecta la relación entre clientes y negocios y
reduce la confianza en la plataforma.

Una validación únicamente en la interfaz no es suficiente, porque la
información mostrada al cliente puede estar desactualizada en el momento
de confirmar y porque varias solicitudes pueden llegar de manera
simultánea. La garantía debe aplicarse en el momento en que se actualiza
el stock.

Controlar la concurrencia y ejecutar la validación, la actualización y el
registro como una operación transaccional evita la sobreventa y mantiene
el stock consistente ante operaciones simultáneas.

---

## Consecuencias

### Consecuencias positivas

- Evita la sobreventa.
- Mantiene consistente el stock.
- Permite controlar operaciones concurrentes.
- Facilita la trazabilidad de movimientos.
- Mantiene las reglas de negocio separadas de la infraestructura.

### Consecuencias negativas

- Las operaciones de compra requieren mayor control.
- Puede existir contención cuando varias operaciones intentan modificar
  simultáneamente el mismo inventario.
- La implementación requiere mayor cuidado para evitar estados
  inconsistentes.
- Puede aumentar la complejidad de los casos de uso relacionados con
  pedidos e inventario.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** al ejecutarse inicialmente dentro de una
  misma aplicación, la coordinación entre pedidos e inventario puede
  gestionarse de manera centralizada y consistente.
- **ADR-002 — Clean Architecture:** define la ubicación de las reglas de
  consistencia en el dominio y de los mecanismos de persistencia en la
  infraestructura.
- **ADR-007 — Pedidos Multivendedor:** un pedido puede incluir productos de
  distintos negocios; cada confirmación de pedido depende de la
  disponibilidad del inventario de los productos involucrados, por lo que
  pedidos e inventario deben coordinarse.

---

## Trazabilidad

```text
DA-05
  ↓
ADR-003
  ↓
Módulo Inventario
  ↓
Casos de uso de validación y actualización de stock
  ↓
Persistencia y movimientos de inventario
```
