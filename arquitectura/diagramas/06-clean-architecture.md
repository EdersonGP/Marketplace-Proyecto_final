# Diagrama 4 — Clean Architecture dentro de cada módulo

**Pregunta que responde**: ¿cómo se organiza cada módulo por dentro y hacia dónde apuntan las dependencias?

Decisión: [ADR-002](../decisiones/ADR-002-clean-architecture.md), aplicada con [ADR-009](../decisiones/ADR-009-stack-tecnologico-y-sesion.md). Es complementaria al Monolito Modular de ADR-001: el monolito divide por funcionalidad, Clean Architecture ordena **dentro** de cada módulo. Todos los módulos implementados (`usuarios`, `negocios`, `productos`, `auditoria`) siguen este esquema.

**Las flechas son dependencias de código (quién importa a quién)**. Las dependencias apuntan hacia adentro; la Infraestructura depende del núcleo porque *implementa* sus interfaces (inversión de dependencias).

```mermaid
flowchart TB

    classDef capa fill:#e8f1ff,stroke:#2b6cb0,color:#102a43
    classDef nucleo fill:#fff3cd,stroke:#b7791f,color:#3b2a05
    classDef externo fill:#f4f4f5,stroke:#9ca3af,color:#374151

    cliente["Cliente HTTP"]:::externo

    subgraph MODULO["Un módulo del monolito (por ejemplo: Productos)"]
        direction TB

        PRES["<b>PRESENTACIÓN</b><br/>controladores · DTO (lista blanca) · guardias · filtro de errores<br/><i>Productos: ProductosController, RegistroProductoDto, FiltroErroresProducto</i>"]:::capa

        APP["<b>APLICACIÓN</b><br/>casos de uso y puertos (interfaces)<br/><i>Productos: RegistrarProducto … CambiarPublicacionProducto<br/>ProductoRepositorio, NegocioDelActor, Reloj</i>"]:::capa

        DOM["<b>DOMINIO</b><br/>entidades, reglas e invariantes — sin NestJS, TypeORM ni argon2<br/><i>Productos: Producto, Precio, CategoriaProducto, EstadoProducto</i>"]:::nucleo

        INFRA["<b>INFRAESTRUCTURA</b><br/>persistencia y adaptadores técnicos<br/><i>Productos: ProductoRepositorioTypeorm, ProductoEntidad,<br/>NegocioDelActorNegocios, RelojSistema</i>"]:::capa
    end

    bd[("PostgreSQL")]:::externo

    cliente -->|"HTTP"| PRES
    PRES -->|"invoca"| APP
    APP -->|"usa"| DOM
    INFRA -.->|"implementa los puertos"| APP
    INFRA -->|"reconstruye y persiste entidades"| DOM
    INFRA --> bd
```

## Reglas y cómo se verifican

| # | Regla (ADR-002) | Verificación automática |
|---|-----------------|-------------------------|
| a | El **dominio** no importa NestJS, TypeORM, pg, argon2 ni capas externas | ESLint `no-restricted-imports` por capa (`backend/eslint.config.mjs`) |
| b | La **aplicación** no importa Infraestructura ni Presentación | ídem |
| c | Un módulo importa de otro **solo por su `index.ts`** (API pública) | ídem, con `MODULOS` incluyendo `productos` |
| d | Rol y pertenencia se verifican en el **caso de uso** (aplicación), no solo en la guardia (presentación) | Pruebas unitarias de cada caso de uso + `PoliticaAcceso` |

Resultado medido: 0 errores y 0 importaciones ilegales (QA-03.1, QA-03.2, ver [reports/quality/summary/resumen-calidad.md](../../reports/quality/summary/resumen-calidad.md)).

## Trade-off de esta decisión

| Favorece | Cuesta |
|----------|--------|
| Mantenibilidad (QA-03) y testabilidad (QA-04): el dominio y los casos de uso se prueban sin base de datos ni HTTP (puertos simulados) | Más capas y archivos por funcionalidad (en Productos: puertos, adaptador de Negocios, DTO, entidad de persistencia además de la entidad de dominio) |
