# Diagrama de contexto

## 1. Descripción

El diagrama de contexto representa al Marketplace como un único sistema
y muestra su relación con los principales actores externos.

Los actores principales son:

- Cliente.
- Negocio.
- Repartidor.
- Administrador.

También se representan los servicios externos que interactúan con la
plataforma.

## 2. Diagrama

```mermaid
flowchart LR

    Cliente["Cliente"]
    Negocio["Negocio"]
    Repartidor["Repartidor"]
    Admin["Administrador"]

    Sistema["MARKETPLACE<br/>Plataforma Multivendedor"]

    Pago["Servicio externo<br/>de pagos"]
    Notif["Servicio externo<br/>de notificaciones"]

    Cliente -->|"Consulta productos<br/>Realiza compras<br/>Consulta pedidos"| Sistema

    Negocio -->|"Gestiona productos<br/>Administra inventario<br/>Gestiona pedidos"| Sistema

    Repartidor -->|"Consulta entregas<br/>Actualiza estado<br/>Confirma entrega"| Sistema

    Admin -->|"Administra y supervisa<br/>la plataforma"| Sistema

    Sistema -->|"Solicita / valida<br/>operaciones de pago"| Pago

    Sistema -->|"Envía notificaciones"| Notif