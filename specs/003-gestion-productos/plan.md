# Implementation Plan: Gestión de productos

**Branch**: `003-gestion-productos` (no se creó rama; el trabajo continúa en `main`) | **Date**: 2026-11-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-gestion-productos/spec.md`

**Trazabilidad**: RF-11 a RF-17 · RF-04, RF-05 · RNF-10, RNF-11, RNF-13 · DA-03, DA-06 · ADR-001, ADR-002, ADR-005 (solo para dejar fuera la caché), ADR-006, ADR-009 · HU-09 a HU-12 · Módulo: Productos y catálogo (SDD §10.3)

## Summary

Implementar el módulo **Productos** del Monolito Modular (parte de gestión del módulo «Productos y
catálogo»): el responsable de un negocio registra productos con nombre, descripción, categoría de
una lista predefinida y precio opcional; los actualiza; los activa o desactiva; y los publica o
despublica en el catálogo de su negocio (actividad y publicación son estados independientes; no se
publica sin precio). Cada operación verifica rol y pertenencia en el caso de uso mediante la
política de acceso reutilizable del módulo Usuarios (ADR-006), que se amplía de forma aditiva con
cinco operaciones de producto. El producto pertenece al negocio del actor; para conocerlo, el
módulo Negocios expone un contrato público mínimo (`ObtenerNegocioDelResponsable`), cumpliendo lo
que la funcionalidad 002 dejó diferido (research.md §2 de 002). No se toma ninguna decisión
tecnológica nueva: se mantiene el stack de
[ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md). Los detalles de
diseño están en [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5.x sobre Node.js 22 LTS (sin cambios, ADR-009)

**Primary Dependencies**: NestJS, TypeORM, class-validator (ya presentes); sin dependencias nuevas

**Storage**: PostgreSQL, base única compartida; una tabla nueva `productos` sin clave foránea hacia `negocios`, con restricciones que protegen las invariantes (precio válido, estados válidos y «publicado exige precio»)

**Testing**: Jest (unitarias de dominio y aplicación sin base de datos) y supertest (integración de la API contra PostgreSQL de pruebas), más pruebas de concurrencia de la actualización, del cambio de estado y de «publicar frente a quitar el precio». **Medición y validación** (QA-01 a QA-06): Jest Coverage, ESLint (+ `complexity`), jscpd, k6, OpenAPI + Ajv, Postman/newman y OWASP ZAP (ver sección *Quality Attributes* y [research.md](research.md) §13)

**Target Platform**: Servidor con Node.js; cliente web (fuera de esta funcionalidad)

**Project Type**: web-service (módulo nuevo del backend existente; sin frontend)

**Performance Goals**: operaciones de gestión con respuesta inmediata para el usuario (SC-001 de la spec); todas por identificador, sin listados ni búsquedas

**Constraints**: nombre obligatorio de 1 a 120 caracteres; descripción hasta 1000; precio mayor que cero, hasta 2 decimales y máximo 999 999,99; categoría única tomada de una lista predefinida; un producto publicado siempre tiene precio; solo el responsable del negocio gestiona sus productos; las respuestas nunca incluyen datos del responsable; comunicaciones solo por canal cifrado (RNF-12)

**Scale/Scope**: un módulo nuevo, 5 operaciones HTTP (ver [contracts/productos-api.md](contracts/productos-api.md)), 1 entidad persistente, 5 operaciones nuevas en la política de acceso, 1 contrato público nuevo en Negocios

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación inicial | Evaluación tras el diseño |
|-----------|--------------------|---------------------------|
| I. Spec-driven | ✅ El plan cita HU-09 a HU-12 y RF-11 a RF-17; las tres decisiones no respaldadas por la documentación se resolvieron con el usuario el 2026-11-03 (D-1 a D-3) | ✅ El contenido de la lista de categorías, que la spec delegó al plan, se fija en research §5 y se declara para su revisión |
| II. Trazabilidad | ✅ Identificadores citados; los rechazos generan eventos de seguridad con usuario y fecha (FR-016) | ✅ Eventos reutilizan el contrato de las funcionalidades 001 y 002 |
| III. Monolito modular | ✅ Módulo `productos` nuevo; depende solo del `index.ts` de `usuarios`, `negocios` y `auditoria`; la tabla `productos` no referencia tablas de otros módulos | ✅ Sin clave foránea hacia `negocios`; la regla de lint se amplía con el módulo nuevo; Negocios expone solo `ObtenerNegocioDelResponsable` |
| IV. Clean Architecture | ✅ Cuatro capas; dominio sin NestJS ni TypeORM | ✅ Puertos: repositorio de productos, negocio del actor y reloj; el acceso a Negocios se hace mediante un adaptador de Infraestructura, no desde los casos de uso |
| V. Inventario | ✅ No aplica: el producto no tiene stock (spec, Assumptions) | ✅ No aplica |
| VI. Seguridad | ✅ Rol y pertenencia verificados en la capa de Aplicación; guardias solo como primera barrera | ✅ La política incorpora REGISTRAR, ACTUALIZAR, CAMBIAR_ESTADO, CAMBIAR_PUBLICACION y CONSULTAR producto; un producto ajeno o inexistente se rechaza por igual; el negocio del producto nunca se recibe como entrada; la respuesta excluye datos del responsable |
| VII. Flujo compra/entrega | ✅ No aplica | ✅ No aplica |
| VIII. Pruebas | ✅ Cada criterio de aceptación de HU-09 a HU-12 mapeado a pruebas, con casos negativos de rol y pertenencia con dos negocios reales | ✅ Ver [quickstart.md](quickstart.md) |
| IX. Incremental | ✅ Fuera de alcance: consulta por Clientes, búsqueda, listados, stock, carrito, administración de productos y de categorías, imágenes, baja de productos | ✅ Solo se amplía la política y el contrato de Negocios con lo que exigen los RF de esta funcionalidad; no se añade un endpoint para listar categorías (research §5) |
| X. Documentación | ✅ SDD §10.3, ADR-006 y los requisitos se verifican en las tareas finales; sin ADR nuevo porque no hay decisión arquitectónica nueva | ✅ La ampliación de la política y el nuevo contrato de Negocios se registran en data-model.md y en la verificación de ADR-006 |

**ADR-005 (caché)**: no se aplica caché en esta funcionalidad. Las operaciones de gestión leen
siempre de la fuente principal; el uso de caché sobre el catálogo corresponde a la funcionalidad
de consulta (SDD §10.3).

**Resultado**: sin violaciones; no se requiere Complexity Tracking.

## Quality Attributes

Los escenarios medibles (estímulo, condición, respuesta, métrica, umbral, herramienta y evidencia) están en la sección *Quality Attributes* de [spec.md](spec.md); la matriz global, en [docs/calidad/atributos-de-calidad.md](../../docs/calidad/atributos-de-calidad.md). Este plan responde a cada atributo con una táctica, un componente y una forma de comprobarlo:

| QA | Táctica adoptada en el diseño | Componente | Cómo se comprueba | Evidencia |
|----|-------------------------------|------------|-------------------|-----------|
| QA-01 Rendimiento | Acceso por clave primaria; índice `ix_productos_negocio`; `UPDATE` solo de las columnas modificadas; sin caché en la gestión (ADR-005) | `ProductoRepositorioTypeorm`, migración `CrearProductos` | k6 sobre los 5 endpoints (`backend/tests/performance/productos.js`) | `reports/quality/performance/` |
| QA-02 Seguridad | `PoliticaAcceso` ampliada con 5 operaciones; verificación en el caso de uso; negocio tomado de la sesión; 403 uniforme para ajeno e inexistente; evento por rechazo | `acceso-producto`, `NegocioDelActor` → `ObtenerNegocioDelResponsable`, `RegistroEventosSeguridad` | Jest + supertest con dos negocios reales; OWASP ZAP | `reports/quality/summary/`, `reports/quality/security/` |
| QA-03 Mantenibilidad | Cuatro capas; dependencias hacia adentro; `index.ts` como API pública; puerto + adaptador para hablar con Negocios | Todo `src/modules/productos/` | ESLint (capas y módulos, `complexity`), jscpd | `reports/quality/maintainability/` |
| QA-04 Testabilidad | Puertos (`ProductoRepositorio`, `NegocioDelActor`, `Reloj`) con dobles en memoria; dominio sin framework | `dominio/`, `aplicacion/puertos/` | Jest Coverage; suite completa | `reports/quality/coverage/`, `reports/quality/summary/` |
| QA-05 Interoperabilidad | Contrato OpenAPI único; DTO con lista blanca; precio como cadena decimal; errores con forma uniforme | `ProductosController`, DTO, `docs/api/openapi.yaml` | Prueba de conformidad OpenAPI + Ajv; colección Postman | `reports/quality/summary/`, `reports/quality/interoperability/` |
| QA-06 Disponibilidad | Filtro de errores de dominio (un error no tumba el servicio); `GET /salud` | `FiltroErroresProducto`, `SaludController` | `GET /salud` (Jest); tasa de éxito bajo carga (k6) | `reports/quality/summary/`, `reports/quality/performance/` |

**Trade-offs asumidos** (detalle en [research.md](research.md)): la verificación de pertenencia añade dos lecturas por solicitud a cambio de aislamiento garantizado (QA-02 frente a QA-01); la separación en capas añade archivos a cambio de mantenibilidad y testabilidad (QA-03/QA-04 frente a simplicidad); la ausencia de caché mantiene la gestión consistente a cambio de no reducir latencia (QA-01).

## Project Structure

### Documentation (this feature)

```text
specs/003-gestion-productos/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   └── productos-api.md # Fase 1
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit-tasks; no lo crea este comando)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── app.module.ts                    # importa ProductosModule solo por su index.ts
│   ├── compartido/salud.controller.ts   # GET /salud (QA-06)
│   └── modules/
│       ├── usuarios/                    # cambio aditivo
│       │   └── dominio/politica-acceso.ts  # + 5 operaciones de producto
│       ├── negocios/                    # cambio aditivo
│       │   ├── index.ts                 # + exporta ObtenerNegocioDelResponsable
│       │   ├── negocios.module.ts       # + exports del caso de uso
│       │   └── aplicacion/obtener-negocio-del-responsable.ts
│       └── productos/
│           ├── index.ts                 # API pública: ProductosModule
│           ├── productos.module.ts
│           ├── dominio/                 # Producto, Precio, categorías, estados, errores
│           ├── aplicacion/              # casos de uso y puertos
│           ├── infraestructura/         # entidad, repositorio TypeORM, adaptador de Negocios, reloj
│           └── presentacion/            # productos.controller, DTO, filtro de errores
├── migrations/                          # + CrearProductos
└── tests/
    ├── performance/productos.js         # k6: QA-01 y QA-06
    ├── unit/productos/                  # dominio y aplicación sin base de datos
    ├── integration/productos/           # API + PostgreSQL
    └── concurrency/                     # actualización, estado y «publicar frente a quitar precio»
```

**Structure Decision**: mismo patrón que las funcionalidades 001 y 002: un directorio por módulo
bajo `src/modules/` y cuatro capas dentro (ADR-001, ADR-002). Los cambios en módulos existentes
son aditivos y se limitan a su contrato público: nuevas operaciones en la política de acceso de
Usuarios y un caso de uso de solo lectura exportado por Negocios. La regla de lint de importaciones
entre módulos se amplía con `productos`.

## Complexity Tracking

Sin violaciones de la constitución; no aplica.
