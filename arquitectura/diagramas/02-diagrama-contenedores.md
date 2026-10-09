# Diagrama de contenedores

## 1. Descripción

El diagrama de contenedores representa los principales elementos
tecnológicos que conforman la solución y la relación entre los actores,
la aplicación web, el backend, la persistencia y los servicios externos.

La arquitectura se mantiene como un **Monolito Modular**, por lo que los
módulos principales forman parte de una misma aplicación backend.

Los módulos se organizan internamente mediante los principios de
**Clean Architecture**.

## 2. Diagrama

```mermaid
flowchart TB

    Cliente["Cliente"]
    Negocio["Negocio"]
    Repartidor["Repartidor"]
    Admin["Administrador"]

    Web["Aplicación Web / PWA"]

    subgraph BACKEND["Backend — Monolito Modular"]

        API["API / Aplicación Backend"]

        subgraph MODULOS["Módulos del Marketplace"]

            Usuarios["Usuarios y<br/>Autenticación"]
            Negocios["Negocios"]
            Catalogo["Productos y<br/>Catálogo"]
            Inventario["Inventario"]
            Carrito["Carrito"]
            Pedidos["Pedidos<br/>Multivendedor"]
            Pagos["Pagos"]
            Recojo["Recojo"]
            Delivery["Delivery"]
            Notificaciones["Notificaciones"]
            Administracion["Administración"]
            Auditoria["Auditoría"]

        end

    end

    DB[("Base de datos")]
    Cache[("Caché selectiva")]

    PagoExt["Servicio externo<br/>de pagos"]
    NotifExt["Servicio externo<br/>de notificaciones"]

    Cliente --> Web
    Negocio --> Web
    Repartidor --> Web
    Admin --> Web

    Web --> API

    API --> Usuarios
    API --> Negocios
    API --> Catalogo
    API --> Inventario
    API --> Carrito
    API --> Pedidos
    API --> Pagos
    API --> Recojo
    API --> Delivery
    API --> Administracion
    API --> Auditoria

    Usuarios --> DB
    Negocios --> DB
    Catalogo --> DB
    Inventario --> DB
    Carrito --> DB
    Pedidos --> DB
    Pagos --> DB
    Recojo --> DB
    Delivery --> DB
    Auditoria --> DB

    Catalogo --> Cache

    Pagos --> PagoExt
    Notificaciones --> NotifExt
    Delivery --> Notificaciones