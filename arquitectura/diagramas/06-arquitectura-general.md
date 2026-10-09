# Arquitectura general del sistema

## 1. Descripción

La arquitectura general representa la relación entre los usuarios, la
aplicación web, el backend organizado como Monolito Modular, la
persistencia y los servicios externos.

La solución utiliza Clean Architecture como enfoque interno y mantiene
separadas las responsabilidades de los principales módulos del
Marketplace.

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

        subgraph MODULOS["MÓDULOS"]

            Usuarios["Usuarios y<br/>Autenticación"]

            Negocios["Negocios"]

            Catalogo["Productos y<br/>Catálogo"]

            Inventario["Inventario"]

            Carrito["Carrito"]

            Pedidos["Pedidos<br/>Multivendedor"]

            Pagos["Pagos"]

            Delivery["Delivery"]

            Administracion["Administración"]

            Auditoria["Auditoría"]

        end

        subgraph CLEAN["ORGANIZACIÓN INTERNA"]
            Dominio["Dominio"]
            Aplicacion["Aplicación"]
            Infraestructura["Infraestructura"]
        end
    end

    DB[("Base de datos")]
    Cache[("Caché selectiva")]

    PagoExt["Proveedor externo<br/>de pagos"]
    Notif["Servicio de<br/>notificaciones"]

    Cliente --> Web
    Negocio --> Web
    Repartidor --> Web
    Admin --> Web

    Web --> Usuarios
    Web --> Negocios
    Web --> Catalogo
    Web --> Inventario
    Web --> Carrito
    Web --> Pedidos
    Web --> Pagos
    Web --> Delivery
    Web --> Administracion

    Usuarios --> Dominio
    Negocios --> Dominio
    Catalogo --> Dominio
    Inventario --> Dominio
    Carrito --> Dominio
    Pedidos --> Dominio
    Pagos --> Dominio
    Delivery --> Dominio

    Dominio --> Aplicacion
    Aplicacion --> Infraestructura

    Infraestructura --> DB

    Catalogo --> Cache

    Pagos --> PagoExt
    Delivery --> Notif