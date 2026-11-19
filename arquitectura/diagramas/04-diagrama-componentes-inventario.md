# Diagrama de componentes — Módulo de Inventario

> **Estado: PLANIFICADO.** El módulo **Inventario** todavía no está implementado: este diagrama es diseño conceptual (ADR-001, SDD §10) y **no** representa código existente. El único módulo con diagrama de componentes basado en código real es [Productos](07-componentes-productos.md). Leyenda y nombres oficiales: [README.md](README.md).

## 1. Descripción

El módulo de Inventario administra las existencias de productos
pertenecientes a los diferentes negocios registrados en el Marketplace.

Su responsabilidad principal es mantener la disponibilidad de los
productos y controlar las operaciones que modifican el stock.

Debido a la posibilidad de operaciones simultáneas, este módulo debe
aplicar las decisiones establecidas en ADR-003 para evitar situaciones
de sobreventa.

---

## 2. Diagrama

```mermaid
flowchart LR

    UI["Presentación<br/>API / Controlador"]

    subgraph APP["APLICACIÓN"]
        Consultar["Consultar stock"]
        Actualizar["Actualizar stock"]
        Movimiento["Registrar movimiento"]
        Validar["Validar disponibilidad"]
    end

    subgraph DOM["DOMINIO"]
        Inventario["Entidad Inventario"]
        Stock["Regla de stock"]
        MovimientoDom["Movimiento de inventario"]
    end

    subgraph INFRA["INFRAESTRUCTURA"]
        Repo["Repositorio de inventario"]
        Persistencia[("Base de datos")]
    end

    UI --> Consultar
    UI --> Actualizar

    Consultar --> Inventario
    Actualizar --> Validar
    Actualizar --> Movimiento

    Validar --> Stock
    Movimiento --> MovimientoDom

    Consultar --> Repo
    Actualizar --> Repo
    Movimiento --> Repo

    Repo --> Persistencia
```
