# Implementation Plan: Gestión de negocios

**Branch**: `002-gestion-negocios` | **Date**: 2026-11-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-gestion-negocios/spec.md`

**Trazabilidad**: RF-06 a RF-10 · RF-04, RF-05 · RNF-10, RNF-11, RNF-13 · DA-03, DA-06 · ADR-001, ADR-002, ADR-006, ADR-009 · HU-05 a HU-08 · Módulo: Negocios

## Summary

Implementar el módulo **Negocios** del Monolito Modular: un usuario con rol Negocio/Vendedor
registra su negocio (uno por usuario), actualiza su información y su ubicación (dirección
en texto), lo activa o desactiva temporalmente, y cualquier usuario autenticado, en
particular un Cliente, consulta su información pública con su estado. Cada operación de
gestión verifica rol y pertenencia en el caso de uso mediante la política de acceso
reutilizable del módulo Usuarios (ADR-006); para ello se amplía de forma aditiva el catálogo
de operaciones de esa política. El módulo Negocios es dueño de la asociación usuario–negocio
y construye el `Actor` con su `negocioId` antes de consultar la política. No se toma ninguna
decisión tecnológica nueva: se mantiene el stack de [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md).
Los detalles de diseño están en [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5.x sobre Node.js 22 LTS (sin cambios, ADR-009)

**Primary Dependencies**: NestJS, TypeORM, class-validator (ya presentes); sin dependencias nuevas

**Storage**: PostgreSQL, base única compartida; una tabla nueva `negocios` con restricción de unicidad sobre el responsable

**Testing**: Jest (unitarias de dominio y aplicación sin base de datos) y supertest (integración de la API contra PostgreSQL de pruebas), más una prueba de concurrencia del doble registro

**Target Platform**: Servidor con Node.js; cliente web (fuera de esta funcionalidad)

**Project Type**: web-service (módulo nuevo del backend existente; sin frontend)

**Performance Goals**: operaciones de gestión y consulta con respuesta inmediata para el usuario (SC-001, SC-005 de la spec); una consulta por identificador, sin listados

**Constraints**: un negocio por usuario; nombre obligatorio de 1 a 120 caracteres; ubicación en texto de hasta 300 caracteres; solo el responsable gestiona su negocio; la información pública nunca incluye datos del responsable; comunicaciones solo por canal cifrado (RNF-12)

**Scale/Scope**: un módulo nuevo, 5 operaciones HTTP (ver [contracts/negocios-api.md](contracts/negocios-api.md)), 1 entidad persistente, 4 operaciones nuevas en la política de acceso

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación inicial | Evaluación tras el diseño |
|-----------|--------------------|---------------------------|
| I. Spec-driven | ✅ El plan cita HU-05 a HU-08 y RF-06 a RF-10; las 3 decisiones no respaldadas por la documentación se resolvieron en la clarificación del 2026-11-02 | ✅ Sin cambios |
| II. Trazabilidad | ✅ Identificadores citados; los rechazos generan eventos de seguridad con usuario y fecha (FR-015) | ✅ Eventos reutilizan el contrato de la funcionalidad 001 |
| III. Monolito modular | ✅ Módulo `negocios` nuevo; depende solo del `index.ts` de `usuarios` y de `auditoria`; la tabla `negocios` no referencia tablas de otros módulos | ✅ Sin clave foránea hacia `usuarios`; la regla de lint (T005 de 001) se amplía con el módulo nuevo |
| IV. Clean Architecture | ✅ Cuatro capas; dominio sin NestJS ni TypeORM | ✅ Puertos: repositorio de negocios, reloj y auditoría; la política de acceso se consulta en los casos de uso |
| V. Inventario | ✅ No aplica | ✅ No aplica |
| VI. Seguridad | ✅ Rol y pertenencia verificados en la capa de Aplicación; guardias solo como primera barrera | ✅ La política incorpora REGISTRAR, ACTUALIZAR, CAMBIAR_ESTADO y CONSULTAR negocio; un negocio nunca accede a otro (RNF-13); la respuesta pública excluye datos del responsable |
| VII. Flujo compra/entrega | ✅ No aplica | ✅ No aplica |
| VIII. Pruebas | ✅ Cada criterio de aceptación de HU-05 a HU-08 mapeado a pruebas, con casos negativos de rol y pertenencia con dos negocios reales | ✅ Ver [quickstart.md](quickstart.md) |
| IX. Incremental | ✅ Fuera de alcance: listado/búsqueda de negocios, gestión por el Administrador (RF-90, RF-91), baja de negocios, productos | ✅ Solo se amplía la política con lo que exigen los RF de esta funcionalidad |
| X. Documentación | ✅ SDD §11.2 y ADR-006 no cambian de decisión; se verifican en las tareas finales; sin ADR nuevo porque no hay decisión arquitectónica nueva | ✅ La ampliación de la política se registra en data-model.md y en la verificación de ADR-006 |

**Resultado**: sin violaciones; no se requiere Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-gestion-negocios/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   └── negocios-api.md  # Fase 1
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit-tasks; no lo crea este comando)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── app.module.ts                    # importa NegociosModule solo por su index.ts
│   └── modules/
│       ├── usuarios/                    # cambios aditivos (ver más abajo)
│       │   ├── index.ts                 # + exporta MotivoRechazo y TipoEventoSeguridad
│       │   └── dominio/politica-acceso.ts  # + 4 operaciones de negocio
│       └── negocios/
│           ├── index.ts                 # API pública: NegociosModule
│           ├── negocios.module.ts
│           ├── dominio/                 # Negocio, EstadoNegocio, errores
│           ├── aplicacion/              # casos de uso y puertos
│           ├── infraestructura/         # entidad y repositorio TypeORM
│           └── presentacion/            # negocios.controller, DTO, filtro de errores
├── migrations/                          # + CrearNegocios
└── tests/
    ├── unit/negocios/                   # dominio y aplicación sin base de datos
    ├── integration/negocios/            # API + PostgreSQL
    └── concurrency/                     # doble registro y doble actualización simultáneos
```

**Structure Decision**: mismo patrón que la funcionalidad 001: un directorio por módulo bajo
`src/modules/` y cuatro capas dentro (ADR-001, ADR-002). Los únicos cambios en el módulo
Usuarios son aditivos y se limitan a su contrato público: nuevas operaciones en la política
de acceso y la exportación de los tipos de motivo y de evento de seguridad, de modo que
Negocios emita eventos con el mismo vocabulario sin importar archivos internos de Usuarios.
La regla de lint de importaciones entre módulos se amplía con `negocios`.

## Complexity Tracking

Sin violaciones de la constitución; no aplica.
