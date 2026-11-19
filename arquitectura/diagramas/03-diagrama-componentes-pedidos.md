# Diagrama de componentes — Módulo de Pedidos

> **Estado: PLANIFICADO.** El módulo **Pedidos** todavía no está implementado: este diagrama es diseño conceptual (ADR-001, SDD §10) y **no** representa código existente. El único módulo con diagrama de componentes basado en código real es [Productos](07-componentes-productos.md). Leyenda y nombres oficiales: [README.md](README.md).

## 1. Descripción

El módulo de Pedidos gestiona la creación y seguimiento de las compras
realizadas por los clientes.

Debido a que el Marketplace es multivendedor, el módulo debe permitir
representar un pedido general y dividirlo en subpedidos correspondientes
a los diferentes negocios.

El módulo seguirá los principios de Clean Architecture para separar las
reglas de negocio de los mecanismos externos.

## 2. Diagrama

```mermaid
flowchart LR

    UI["Presentación<br/>API / Controlador"]

    subgraph APP["APLICACIÓN"]
        UC1["Crear pedido"]
        UC2["Consultar pedido"]
        UC3["Actualizar estado"]
        UC4["Crear subpedidos"]
    end

    subgraph DOM["DOMINIO"]
        Pedido["Entidad Pedido"]
        Subpedido["Entidad Subpedido"]
        Regla["Reglas de negocio"]
    end

    subgraph INFRA["INFRAESTRUCTURA"]
        Repo["Repositorio de pedidos"]
        InventarioPort["Puerto de inventario"]
        PagoPort["Puerto de pagos"]
        DB[("Base de datos")]
    end

    UI --> UC1
    UI --> UC2
    UI --> UC3

    UC1 --> UC4
    UC1 --> Pedido
    UC4 --> Subpedido

    Pedido --> Regla
    Subpedido --> Regla

    UC1 --> Repo
    UC1 --> InventarioPort
    UC1 --> PagoPort

    Repo --> DB
```
