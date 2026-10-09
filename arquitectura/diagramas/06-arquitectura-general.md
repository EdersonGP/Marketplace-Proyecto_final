# Arquitectura general del sistema

## 1. Descripción

La arquitectura general representa la relación entre los usuarios, la
aplicación web, el backend organizado como Monolito Modular, la
organización interna mediante Clean Architecture, la persistencia y los
servicios externos.

La solución utiliza un Monolito Modular como estilo arquitectónico
principal y Clean Architecture como enfoque para organizar internamente
sus módulos.

## 2. Diagrama

```mermaid
flowchart TB

    subgraph ACTORES["ACTORES"]
        Cliente["Cliente"]
        Negocio["Negocio"]
        Repartidor["Repartidor"]
        Admin["Administrador"]
    end

    subgraph PRESENTACION["PRESENTACIÓN"]
        Web["Aplicación Web / PWA"]
    end

    subgraph BACKEND["BACKEND — MONOLITO MODULAR"]

        subgraph MODULOS["MÓDULOS DEL MARKETPLACE"]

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

        subgraph CLEAN["CLEAN ARCHITECTURE"]

            PresentacionInterna["Presentación"]
            Aplicacion["Aplicación"]
            Dominio["Dominio"]
            Infraestructura["Infraestructura"]

        end
    end

    DB[("Base de datos")]
    Cache[("Caché selectiva")]

    PagoExt["Proveedor externo<br/>de pagos"]
    NotifExt["Servicio externo<br/>de notificaciones"]

    Cliente --> Web
    Negocio --> Web
    Repartidor --> Web
    Admin --> Web

    Web --> PresentacionInterna

    PresentacionInterna --> Aplicacion
    Aplicacion --> Dominio

    Infraestructura -.->|Implementa interfaces| Aplicacion
    Infraestructura -.->|Implementa interfaces| Dominio

    Infraestructura --> DB

    Catalogo --> Cache

    Pagos --> PagoExt
    Notificaciones --> NotifExt

    Delivery --> Notificaciones