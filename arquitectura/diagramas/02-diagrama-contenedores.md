# Diagrama 2 — Contenedores (C4, nivel 2)

**Pregunta que responde**: ¿de qué piezas ejecutables se compone el sistema y qué módulos tiene hoy el backend?

La arquitectura real es: **una API backend (Monolito Modular, ADR-001)** con módulos organizados internamente en Clean Architecture (ADR-002), **una sola base de datos PostgreSQL** (ADR-009) y, hoy, clientes HTTP que consumen la API directamente. La aplicación web, la caché, los pagos y las notificaciones son **PLANIFICADO**.

```mermaid
flowchart TB

    %% modulos-implementados: usuarios, negocios, productos, auditoria
    %% (la prueba backend/tests/unit/documentacion/diagramas.spec.ts compara esta línea con backend/src/modules/)

    classDef impl fill:#e8f1ff,stroke:#2b6cb0,color:#102a43
    classDef plan fill:#f4f4f5,stroke:#9ca3af,stroke-dasharray:5 3,color:#6b7280
    classDef dato fill:#e6f6ec,stroke:#2f855a,color:#12351f

    personas["<b>Cliente · Negocio/Vendedor · Administrador</b><br/>[Personas]"]:::impl
    web["<b>Aplicación Web / PWA</b><br/>[Contenedor · PLANIFICADO]"]:::plan

    subgraph BACKEND["<b>API Backend — Monolito Modular</b>  [Contenedor · NestJS · Node.js 22 · IMPLEMENTADO]"]
        direction TB

        subgraph IMPLEMENTADOS["Módulos IMPLEMENTADOS"]
            direction LR
            usuarios["<b>Usuarios</b><br/>registro · sesión · perfil · roles<br/>PoliticaAcceso · guardias"]:::impl
            negocios["<b>Negocios</b><br/>negocio · ubicación · estado<br/>ObtenerNegocioDelResponsable"]:::impl
            productos["<b>Productos</b><br/>registro · precio · categoría<br/>estado · publicación"]:::impl
            auditoria["<b>Auditoría</b><br/>eventos de seguridad<br/>(ACCESO_RECHAZADO, …)"]:::impl
        end

        transversal["Transversal: configuración HTTP · filtro de errores · GET /salud"]:::impl

        subgraph PLANIFICADOS["Módulos PLANIFICADOS (ADR-001) — no existen en el código"]
            direction LR
            catalogo["Catálogo<br/>(consulta de Productos<br/>por Clientes)"]:::plan
            inventario["Inventario"]:::plan
            carrito["Carrito"]:::plan
            pedidos["Pedidos<br/>Multivendedor"]:::plan
            pagosm["Pagos"]:::plan
            recojo["Recojo"]:::plan
            delivery["Delivery"]:::plan
            notificaciones["Notificaciones"]:::plan
            administracion["Administración"]:::plan
        end
    end

    db[("<b>PostgreSQL</b><br/>[Contenedor · IMPLEMENTADO]<br/>base única compartida<br/>usuarios · sesiones · intentos_acceso<br/>eventos_seguridad · negocios · productos")]:::dato
    cache[("<b>Caché selectiva</b><br/>[PLANIFICADO · ADR-005]")]:::plan
    pagosExt["<b>Proveedor de pagos</b><br/>[Externo · PLANIFICADO]"]:::plan
    notifExt["<b>Servicio de notificaciones</b><br/>[Externo · PLANIFICADO]"]:::plan

    personas -->|"hoy: consumo directo de la API<br/>HTTPS · JSON · REST (docs/api/openapi.yaml)"| BACKEND
    personas -.->|"PLANIFICADO"| web
    web -.->|"PLANIFICADO"| BACKEND

    negocios -->|"usa política y guardias"| usuarios
    productos -->|"usa política y guardias"| usuarios
    productos -->|"ObtenerNegocioDelResponsable"| negocios
    usuarios -->|"registra eventos"| auditoria
    negocios -->|"registra eventos"| auditoria
    productos -->|"registra eventos"| auditoria

    usuarios -->|"TypeORM"| db
    negocios -->|"TypeORM"| db
    productos -->|"TypeORM"| db
    auditoria -->|"TypeORM"| db

    catalogo -.-> cache
    pagosm -.-> pagosExt
    notificaciones -.-> notifExt
```

## Reglas que el diagrama representa y que el código hace cumplir

| Regla | Cómo se verifica |
|-------|------------------|
| Un módulo solo depende de otro por su `index.ts` (flechas entre módulos implementados) | ESLint `no-restricted-imports` (QA-03.2): 0 importaciones ilegales |
| Sin ciclos entre módulos: `productos → negocios → usuarios → auditoría` | Revisión de imports + regla anterior |
| Base de datos única y sin claves foráneas entre módulos | Migraciones `backend/migrations/` |
| Los módulos «implementados» del diagrama son exactamente los directorios de `backend/src/modules/` | `backend/tests/unit/documentacion/diagramas.spec.ts` |

## Notas

- «Productos» es la parte de **gestión** del módulo *Productos y catálogo* del SDD §10.3. La consulta de catálogo por Clientes (RF-18 en adelante) es el módulo **Catálogo**, PLANIFICADO.
- «Transversal» agrupa lo que no es un módulo: `configurarAplicacion` (helmet, cookies, HTTPS, validación), `FiltroExcepciones` y `SaludController`.
