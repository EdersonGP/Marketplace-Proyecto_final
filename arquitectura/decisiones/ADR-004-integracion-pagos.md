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