# ADR-004: Integración de pagos

## Estado

Aceptada

## Contexto

El Marketplace permitirá a los clientes realizar compras de productos
ofrecidos por diferentes negocios.

Como parte del proceso de compra, el sistema deberá permitir gestionar
pagos asociados a los pedidos.

El procesamiento del pago puede depender de un servicio externo
especializado, por lo que la plataforma no deberá implementar directamente
toda la infraestructura necesaria para procesar transacciones financieras.

Además, el resultado del pago debe quedar relacionado con el pedido
correspondiente para determinar si la operación puede continuar.

---

## Problema

Se necesita definir cómo se integrará el Marketplace con un servicio
externo de pagos y cómo se gestionarán los diferentes resultados de una
operación de pago.

El sistema debe contemplar situaciones como:

- Pago aprobado.
- Pago rechazado.
- Pago pendiente.
- Error de comunicación.
- Cancelación de una operación.
- Confirmación posterior del resultado del pago.

También se debe evitar que la lógica principal del Marketplace quede
fuertemente acoplada a un proveedor específico.

---

## Decisión

El sistema utilizará un **adaptador de pagos** para comunicarse con
servicios externos de procesamiento de pagos.

La lógica principal del Marketplace interactuará con una interfaz interna
de pago, mientras que la comunicación con el proveedor concreto será
realizada por un adaptador de infraestructura.

Conceptualmente:

```text
                 MARKETPLACE
                      │
                      ▼
                Caso de uso
                 Procesar pago
                      │
                      ▼
              Interfaz de pago
                      │
                      ▼
              Adaptador de pago
                      │
                      ▼
          Servicio externo de pago
```

El proveedor concreto de pagos no se define en este ADR. La decisión
establece la forma de integración, de modo que el proveedor pueda
seleccionarse o sustituirse en la implementación sin modificar la lógica
principal del Marketplace.

---

## Gestión de resultados del pago

El caso de uso de pago interpretará el resultado informado por el servicio
externo y lo representará mediante estados internos del Marketplace,
independientes del vocabulario del proveedor:

- **Aprobado:** el pago fue aceptado y el pedido puede continuar.
- **Rechazado:** el pago no fue aceptado y el pedido no continúa.
- **Pendiente:** el resultado aún no es definitivo y debe esperarse su
  confirmación.
- **Error de comunicación:** no fue posible conocer el resultado; la
  operación no se considera aprobada hasta confirmarlo.
- **Cancelado:** la operación fue cancelada antes de completarse.

Cuando el resultado definitivo se recibe de manera posterior, el sistema
actualizará el estado del pago y lo reflejará en el pedido asociado.

El resultado de cada pago quedará relacionado con su pedido y registrado,
de modo que pueda conocerse qué ocurrió con la operación.

---

## Relación con Pedidos e Inventario

El pago está asociado a un pedido, y el estado del pago determina si el
pedido puede continuar.

Cuando un pago no se aprueba, se cancela o expira sin confirmación, el
pedido no debe continuar y la disponibilidad comprometida en el
inventario debe tratarse de forma coherente con lo definido en ADR-003.

---

## Relación con Clean Architecture

Esta decisión se aplica siguiendo la organización definida en ADR-002:

- El **dominio** contiene las reglas relacionadas con el estado del pago y
  su relación con el pedido.
- La **aplicación** define el caso de uso de procesar pago y la interfaz de
  pago que necesita.
- La **infraestructura** contiene el adaptador que se comunica con el
  servicio externo.
- El dominio y la aplicación no dependen de los detalles del proveedor.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-03 — Seguridad**
- **DA-06 — Mantenibilidad**

También contribuye a:

- DA-04 — Disponibilidad, al contemplar errores de comunicación con el
  servicio externo.
- DA-05 — Consistencia del inventario, al coordinar el resultado del pago
  con el pedido y el inventario.
- DA-07 — Trazabilidad, mediante el registro del resultado de los pagos.

---

## Justificación

El procesamiento de pagos es una responsabilidad especializada que se
apoya en un servicio externo. Delegarla evita que el Marketplace
implemente directamente la infraestructura necesaria para procesar
transacciones financieras.

El uso de una interfaz interna y un adaptador evita acoplar la lógica del
Marketplace a un proveedor específico. Los cambios del proveedor, o su
sustitución, se concentran en el adaptador.

Representar los resultados mediante estados internos permite tratar de
manera explícita los casos que no son un éxito inmediato, como los pagos
pendientes, los errores de comunicación o las confirmaciones posteriores.

Además, la interfaz de pago permite probar el caso de uso sin depender del
servicio externo y deja la arquitectura preparada para una implementación
funcional posterior.

---

## Consecuencias

### Consecuencias positivas

- Menor acoplamiento con el proveedor de pagos.
- Facilita sustituir o cambiar el proveedor.
- Permite probar el caso de uso sin el servicio externo.
- Permite tratar de forma explícita los diferentes resultados del pago.
- Facilita la trazabilidad de las operaciones de pago.

### Consecuencias negativas

- Se depende de la disponibilidad del servicio externo.
- Requiere una interfaz y un adaptador adicionales.
- Requiere gestionar resultados pendientes y confirmaciones posteriores.
- La coordinación entre pago, pedido e inventario aumenta la complejidad.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** el módulo de Pagos forma parte de los
  módulos definidos en el monolito y se relaciona con el módulo de Pedidos.
- **ADR-002 — Clean Architecture:** define que la interfaz de pago
  pertenece a las capas internas y el adaptador a la infraestructura.
- **ADR-003 — Consistencia del inventario:** el resultado del pago influye
  en la confirmación del pedido y en la disponibilidad del inventario.

---

## Trazabilidad

```text
DA-03 / DA-06
  ↓
ADR-004
  ↓
Módulo Pagos
  ↓
Caso de uso Procesar pago e interfaz de pago
  ↓
Adaptador de pago y servicio externo
```
