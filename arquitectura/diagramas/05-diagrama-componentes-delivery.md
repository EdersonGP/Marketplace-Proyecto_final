# Diagrama de componentes — Módulo de Delivery

> **Estado: PLANIFICADO.** El módulo **Delivery** todavía no está implementado: este diagrama es diseño conceptual (ADR-001, SDD §10) y **no** representa código existente. El único módulo con diagrama de componentes basado en código real es [Productos](07-componentes-productos.md). Leyenda y nombres oficiales: [README.md](README.md).

## 1. Descripción

El módulo de Delivery gestiona las entregas a domicilio solicitadas por
los clientes.

Sus principales responsabilidades son la creación de entregas,
asignación de repartidores, actualización del estado y confirmación de
la entrega.

---

## 2. Diagrama

```mermaid
flowchart LR

    UI["Presentación<br/>API / Controlador"]

    subgraph APP["APLICACIÓN"]
        Crear["Crear entrega"]
        Asignar["Asignar repartidor"]
        Estado["Actualizar estado"]
        Confirmar["Confirmar entrega"]
    end

    subgraph DOM["DOMINIO"]
        Entrega["Entidad Entrega"]
        Repartidor["Entidad Repartidor"]
        Reglas["Reglas de delivery"]
    end

    subgraph INFRA["INFRAESTRUCTURA"]
        Repo["Repositorio de entregas"]
        Notif["Servicio de notificaciones"]
        DB[("Base de datos")]
    end

    UI --> Crear
    UI --> Asignar
    UI --> Estado
    UI --> Confirmar

    Crear --> Entrega
    Asignar --> Repartidor
    Estado --> Reglas
    Confirmar --> Reglas

    Crear --> Repo
    Asignar --> Repo
    Estado --> Repo
    Confirmar --> Repo

    Repo --> DB

    Estado --> Notif
    Confirmar --> Notif
```
