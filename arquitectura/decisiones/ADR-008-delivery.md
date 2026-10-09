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