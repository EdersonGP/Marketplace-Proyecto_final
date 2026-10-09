# Diagrama de contenedores

## 1. Descripción

El diagrama de contenedores representa los principales componentes
tecnológicos y funcionales que conforman la solución.

La arquitectura se mantiene como un Monolito Modular, por lo que los
módulos principales forman parte de una misma aplicación backend.

## 2. Diagrama

```mermaid
flowchart TB

    Cliente["Cliente"]
    Negocio["Negocio"]
    Repartidor["Repartidor"]
    Admin["Administrador"]

    Frontend["Aplicación Web / PWA"]

    API["API / Backend<br/>Monolito Modular"]

    subgraph MODULOS["Módulos del Marketplace"]

        Usuarios["Usuarios y<br/>Autenticación"]

        Negocios["Negocios"]

        Catalogo["Productos y<br/>Catálogo"]

        Inventario["Inventario"]

        Carrito["Carrito"]

        Pedidos["Pedidos<br/>Multivendedor"]

        Pagos["Pagos"]

        Delivery["Delivery"]

        AdminMod["Administración"]

        Auditoria["Auditoría"]
    end

    DB[("Base de datos")]

    Cache[("Caché")]

    PagoExt["Servicio externo<br/>de pagos"]

    Notif["Servicio externo<br/>de notificaciones"]

    Cliente --> Frontend
    Negocio --> Frontend
    Repartidor --> Frontend
    Admin --> Frontend

    Frontend --> API

    API --> Usuarios
    API --> Negocios
    API --> Catalogo
    API --> Inventario
    API --> Carrito
    API --> Pedidos
    API --> Pagos
    API --> Delivery
    API --> AdminMod
    API --> Auditoria

    Usuarios --> DB
    Negocios --> DB
    Catalogo --> DB
    Inventario --> DB
    Carrito --> DB
    Pedidos --> DB
    Pagos --> DB
    Delivery --> DB
    Auditoria --> DB

    Catalogo --> Cache

    Pagos --> PagoExt
    API --> Notif