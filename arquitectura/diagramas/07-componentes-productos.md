# Diagrama 3 — Componentes del módulo Productos (IMPLEMENTADO)

**Pregunta que responde**: ¿qué componentes tiene el módulo Productos, cómo se relacionan y con qué otros módulos habla?

Corresponde al código de `backend/src/modules/productos/` (funcionalidad [003](../../specs/003-gestion-productos/spec.md)). Los nombres son exactamente los de las clases e interfaces del código; `backend/tests/unit/documentacion/diagramas.spec.ts` comprueba que existen.

```mermaid
flowchart LR

    classDef pres fill:#e8f1ff,stroke:#2b6cb0,color:#102a43
    classDef app fill:#e6f6ec,stroke:#2f855a,color:#12351f
    classDef dom fill:#fff3cd,stroke:#b7791f,color:#3b2a05
    classDef infra fill:#f3e8ff,stroke:#7c3aed,color:#2e1065
    classDef otro fill:#f4f4f5,stroke:#9ca3af,color:#374151

    http["Negocio / Vendedor<br/>(cliente HTTP)"]:::otro

    subgraph PRES["PRESENTACIÓN"]
        ctrl["<b>ProductosController</b><br/>POST /productos<br/>GET · PATCH /productos/:id<br/>PUT …/estado · PUT …/publicacion"]:::pres
        dto["DTO con lista blanca<br/>RegistroProductoDto · ActualizarProductoDto<br/>EstadoProductoDto · PublicacionProductoDto"]:::pres
        filtro["FiltroErroresProducto<br/>400 · 401 · 403"]:::pres
    end

    guardias["GuardiaAutenticacion · GuardiaRoles<br/>(módulo Usuarios)"]:::otro

    subgraph APP["APLICACIÓN"]
        subgraph CASOS["Casos de uso"]
            direction TB
            uc1["RegistrarProducto"]:::app
            uc2["ConsultarProducto"]:::app
            uc3["ActualizarProducto"]:::app
            uc4["CambiarEstadoProducto"]:::app
            uc5["CambiarPublicacionProducto"]:::app
        end
        acceso["acceso-producto<br/>actorConNegocio · buscarProducto · exigirPermiso"]:::app
        subgraph PUERTOS["Puertos"]
            direction TB
            pRepo["«interface»<br/>ProductoRepositorio"]:::app
            pNeg["«interface»<br/>NegocioDelActor"]:::app
            pReloj["«interface»<br/>Reloj"]:::app
        end
    end

    subgraph DOM["DOMINIO"]
        direction TB
        producto["<b>Producto</b><br/>registrar · actualizar<br/>cambiarEstado · cambiarPublicacion · vista"]:::dom
        precio["Precio<br/>(centavos, 0,01–999 999,99)"]:::dom
        categoria["CategoriaProducto<br/>(lista predefinida)"]:::dom
        estado["EstadoProducto<br/>ACTIVO · DESACTIVADO"]:::dom
    end

    subgraph INFRA["INFRAESTRUCTURA"]
        direction TB
        repo["ProductoRepositorioTypeorm"]:::infra
        entidad["ProductoEntidad"]:::infra
        adaptador["NegocioDelActorNegocios"]:::infra
        reloj["RelojSistema"]:::infra
    end

    bd[("PostgreSQL<br/>tabla productos<br/>CHECK: publicado exige precio")]:::otro

    subgraph OTROS["Contratos públicos de otros módulos (solo por su index.ts)"]
        direction TB
        politica["PoliticaAcceso<br/>(Usuarios)"]:::otro
        auditoria["RegistroEventosSeguridad<br/>(Auditoría)"]:::otro
        obtener["ObtenerNegocioDelResponsable<br/>(Negocios)"]:::otro
    end

    http --> ctrl
    ctrl --- dto
    ctrl --- filtro
    ctrl --> guardias
    ctrl --> CASOS

    CASOS --> acceso
    CASOS --> producto
    CASOS --> pRepo
    CASOS --> pReloj
    acceso --> pNeg
    acceso --> politica
    acceso --> auditoria

    producto --> precio
    producto --> categoria
    producto --> estado

    repo -.->|implementa| pRepo
    adaptador -.->|implementa| pNeg
    reloj -.->|implementa| pReloj
    repo --> entidad --> bd
    adaptador --> obtener
```

## Responsabilidades

| Operación (caso de uso) | Ruta | Requisitos | Regla de dominio que aplica |
|-------------------------|------|------------|-----------------------------|
| `RegistrarProducto` | `POST /productos` | RF-11, RF-15, RF-16 | Nace `ACTIVO`, no publicado y en el negocio de la sesión |
| `ConsultarProducto` | `GET /productos/{id}` | consulta de gestión (A-8) | Solo el responsable ve el producto |
| `ActualizarProducto` | `PATCH /productos/{id}` | RF-12, RF-14, RF-15 | No quita el precio de un producto publicado |
| `CambiarEstadoProducto` | `PUT /productos/{id}/estado` | RF-13 | Idempotente; no toca la publicación |
| `CambiarPublicacionProducto` | `PUT /productos/{id}/publicacion` | RF-17 | Publicar exige precio; independiente de la actividad |

## Relaciones con otros módulos

- **Usuarios** (`PoliticaAcceso`, guardias): decide rol y pertenencia (ADR-006).
- **Negocios** (`ObtenerNegocioDelResponsable`): da el negocio del actor; Productos no lee la tabla `negocios` (Principio III).
- **Auditoría** (`RegistroEventosSeguridad`): registra los rechazos `ACCESO_RECHAZADO`.
- **No hay caché ni stock**: la gestión lee de la fuente principal (ADR-005) y el stock será del módulo Inventario (PLANIFICADO).
