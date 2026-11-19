# Trazabilidad extremo a extremo

Cadena completa que debe poder recorrerse en los documentos y en el código:

```text
RF → HU → QA → DA → ADR → Táctica → Componente → Código → Prueba → Métrica → Evidencia
```

| Sigla | Dónde está |
|-------|-----------|
| RF / RNF | [requisitos/03](../../requisitos/03-requisitos-funcionales.md), [requisitos/04](../../requisitos/04-atributos-de-calidad.md) |
| HU | [analisis-del-sistema/01](../../analisis-del-sistema/01-historias-de-usuario.md) |
| QA | [atributos-de-calidad.md](atributos-de-calidad.md) y spec de cada funcionalidad |
| DA | [requisitos/05](../../requisitos/05-drivers-arquitectonicos.md) |
| ADR | [arquitectura/decisiones/](../../arquitectura/decisiones/) |
| Táctica | [SDD §7.3](../SDD/SDD.md) |
| Evidencia | [reports/quality/](../../reports/quality/README.md) |

Esta cadena **extiende** la de SDD §6 y §18 (requisitos → atributos → drivers → decisiones → componentes) con historias, tácticas, código, pruebas, métricas y evidencia. Todas las rutas de código son relativas a `backend/`.

## 1. Cadenas de calidad reutilizadas por todos los requisitos de Productos

| QA | Driver | Decisión (ADR) | Táctica (SDD §7.3) | Componentes | Métrica y evidencia |
|----|--------|----------------|------------------|-------------|---------------------|
| QA-02 Seguridad | DA-03 | ADR-006 (autenticación y autorización); ADR-009 (sesión en servidor, HTTPS) | SDD §7.3: Autenticación · Autorización basada en roles · Aislamiento entre negocios | Usuarios (`PoliticaAcceso`, `GuardiaAutenticacion`, `GuardiaRoles`), Productos (`exigirPermiso`), Negocios (`ObtenerNegocioDelResponsable`), Auditoría | QA-02.1 (Jest), QA-02.2 (ZAP) → `reports/quality/summary/`, `reports/quality/security/` |
| QA-03 Mantenibilidad | DA-06 | ADR-001 (Monolito Modular); ADR-002 (Clean Architecture) | SDD §7.3: Separación de responsabilidades · Bajo acoplamiento · Alta cohesión · Abstracción de infraestructura | Cuatro capas de `src/modules/productos/` y `index.ts` como API pública | QA-03.1 a QA-03.4 → `reports/quality/maintainability/` |
| QA-04 Testabilidad | DA-06 | ADR-002 (puertos permiten probar sin infraestructura); ADR-009 (Jest, supertest) | SDD §7.3: Abstracción de infraestructura | Puertos `ProductoRepositorio`, `NegocioDelActor`, `Reloj`; dobles en `tests/unit/productos/soporte/` | QA-04.1 a QA-04.4 → `reports/quality/coverage/`, `reports/quality/summary/` |
| QA-01 Rendimiento | DA-02 | ADR-005 (principal para DA-02; caché **no aplicada** a la gestión). ADR-009 (PostgreSQL) es el soporte técnico, pero el propio ADR no lo vincula a DA-02 | SDD §7.3: Optimización de acceso a datos (acceso por clave, índice `ix_productos_negocio`, actualización de solo las columnas modificadas) | `ProductoRepositorioTypeorm`, migración `CrearProductos` | QA-01.1 a QA-01.5 → `reports/quality/performance/` |
| QA-05 Interoperabilidad | *(sin driver propio)* | ADR-009 (API REST, JSON, validación de forma en la frontera) | Contrato explícito + validación de forma (DTO con lista blanca) | `ProductosController`, DTO, [openapi.yaml](../api/openapi.yaml), colección Postman | QA-05.1 (Jest + Ajv), QA-05.2 (newman 84/84) → `reports/quality/summary/`, `reports/quality/interoperability/` |
| QA-06 Disponibilidad | DA-04 | ADR-001 (contribuye a DA-04). El ADR que responde principalmente a DA-04 es ADR-008 (Delivery, PLANIFICADO); la recuperación (RNF-09) está **PENDIENTE / DIFERIDO** | SDD §7.3: Manejo de errores · Monitoreo básico | `FiltroErroresProducto`, `FiltroExcepciones`, `SaludController` | QA-06.1, QA-06.2 → `reports/quality/summary/`, `reports/quality/performance/` |

## 2. Productos: RF-11 a RF-17

| RF | HU | QA principales | Componente | Código | Pruebas | Métrica |
|----|----|----------------|------------|--------|---------|---------|
| RF-11 Registrar producto | HU-09 CA-01 | QA-02, QA-03, QA-05, QA-01 | Productos · Usuarios · Negocios | `aplicacion/registrar-producto.ts` (`RegistrarProducto`), `dominio/producto.ts`, `POST /productos` | `tests/unit/productos/aplicacion/registrar-producto.spec.ts`, `tests/integration/productos/registro.e2e-spec.ts`, `tests/unit/usuarios/dominio/politica-acceso.spec.ts` | QA-02.1, QA-04.x, QA-01.1–01.5 |
| RF-12 Actualizar información | HU-10 CA-01 | QA-02, QA-01, QA-05 | Productos | `aplicacion/actualizar-producto.ts` (`ActualizarProducto`), `PATCH /productos/{id}` | `…/actualizar-producto.spec.ts`, `…/actualizacion.e2e-spec.ts`, `tests/concurrency/actualizacion-producto-concurrente.spec.ts` | QA-02.1, QA-01.x |
| RF-13 Activar/desactivar | HU-11 CA-01 | QA-02, QA-06 | Productos | `aplicacion/cambiar-estado-producto.ts` (`CambiarEstadoProducto`), `PUT /productos/{id}/estado` | `…/cambiar-estado-producto.spec.ts`, `…/estado.e2e-spec.ts`, `tests/concurrency/estado-producto-concurrente.spec.ts` | QA-02.1, QA-06.x |
| RF-14 Precio | HU-10 CA-02 | QA-04, QA-02 | Productos | `dominio/precio.ts` (`Precio`), `Producto.actualizar`, restricciones `ck_productos_*` | `tests/unit/productos/dominio/precio.spec.ts`, `…/producto.spec.ts`, `…/repositorio.spec.ts`, `tests/concurrency/publicar-frente-a-precio.spec.ts` | QA-04.1–04.3 |
| RF-15 Categoría | HU-09 CA-03 | QA-05, QA-04 | Productos | `dominio/categoria-producto.ts` (constante, sin tabla ni endpoint) | `…/producto.spec.ts`, `…/registro.e2e-spec.ts`, `…/actualizacion.e2e-spec.ts` | QA-04.x, QA-05.1 |
| RF-16 Información descriptiva | HU-09 CA-02 | QA-04, QA-05 | Productos | `Producto` (`nombre`, `descripcion`), `RegistroProductoDto` | `…/producto.spec.ts`, `…/registro.e2e-spec.ts` | QA-04.x, QA-05.1 |
| RF-17 Publicar en el catálogo | HU-12 CA-01 | QA-02, QA-04, QA-01 | Productos | `aplicacion/cambiar-publicacion-producto.ts` (`CambiarPublicacionProducto`), `PUT /productos/{id}/publicacion`, restricción `ck_productos_publicado_con_precio` | `…/cambiar-publicacion-producto.spec.ts`, `…/publicacion.e2e-spec.ts`, `tests/concurrency/publicar-frente-a-precio.spec.ts` | QA-02.1, QA-04.x, QA-01.x |
| RF-05 / RNF-11 / RNF-13 Control de acceso y aislamiento | HU-10 CA-03 | QA-02 | Usuarios · Productos | `PoliticaAcceso` (5 operaciones de producto), `aplicacion/acceso-producto.ts` | `tests/unit/usuarios/dominio/politica-acceso.spec.ts`, `tests/integration/productos/*.e2e-spec.ts` (dos negocios reales), `tests/integration/productos/eventos-seguridad.e2e-spec.ts` | QA-02.1, QA-02.2 |

Evidencia común: `reports/quality/summary/jest-resultados.json` (pruebas), `reports/quality/coverage/` (cobertura) y `reports/quality/summary/resumen-calidad.md` (matriz).

## 3. Usuarios y Negocios (funcionalidades 001 y 002), a nivel de módulo

Las funcionalidades 001 y 002 tienen sus propias especificaciones, planes, tareas y quickstarts; aquí se resume la cadena para que no queden requisitos aislados.

| RF | HU | QA | DA | ADR | Código | Pruebas (carpeta o archivo) |
|----|----|----|----|-----|--------|-----------------------------|
| RF-01 Registrar usuarios | HU-01 | QA-02 | DA-03 | ADR-006, ADR-009 | `src/modules/usuarios/aplicacion/registrar-usuario.ts` | `tests/unit/usuarios/aplicacion/autenticacion.spec.ts`, `tests/integration/usuarios/registro.e2e-spec.ts` |
| RF-02 Iniciar y cerrar sesión | HU-02 | QA-02 | DA-03 | ADR-006, ADR-009 | `iniciar-sesion.ts`, `cerrar-sesion.ts`, `validar-sesion.ts` | `autenticacion.spec.ts`, `tests/integration/usuarios/sesion.e2e-spec.ts`, `tests/concurrency/bloqueo-concurrente.spec.ts` |
| RF-03 Perfil | HU-03 | QA-02 | DA-03 | ADR-006 | `obtener-perfil.ts`, `actualizar-perfil.ts` | `tests/unit/usuarios/aplicacion/perfil.spec.ts`, `tests/integration/usuarios/perfil.e2e-spec.ts` |
| RF-04 Roles | HU-04 | QA-02 | DA-03 | ADR-006 | `cambiar-rol-usuario.ts`, `dominio/rol.ts` | `cambiar-rol.spec.ts`, `tests/integration/usuarios/roles.e2e-spec.ts`, `tests/concurrency/cambio-rol-concurrente.spec.ts` |
| RF-05 Control de acceso | HU-04 | QA-02 | DA-03 | ADR-006 | `dominio/politica-acceso.ts`, guardias | `politica-acceso.spec.ts`, `tests/integration/usuarios/eventos-seguridad.e2e-spec.ts` |
| RF-06 Registrar negocio | HU-05 | QA-02, QA-03 | DA-03, DA-06 | ADR-001, ADR-002, ADR-006 | `src/modules/negocios/aplicacion/registrar-negocio.ts` | `registrar-negocio.spec.ts`, `tests/integration/negocios/registro.e2e-spec.ts`, `tests/concurrency/registro-negocio-concurrente.spec.ts` |
| RF-07 y RF-08 Información y ubicación | HU-06 | QA-02 | DA-03 | ADR-006 | `actualizar-negocio.ts`, `registrar-ubicacion.ts` | `actualizar-negocio.spec.ts`, `tests/integration/negocios/actualizacion.e2e-spec.ts`, `tests/concurrency/actualizacion-negocio-concurrente.spec.ts` |
| RF-09 Activar/desactivar negocio | HU-07 | QA-02 | DA-03 | ADR-006 | `cambiar-estado-negocio.ts` | `cambiar-estado-negocio.spec.ts`, `tests/integration/negocios/estado.e2e-spec.ts`, `tests/concurrency/estado-negocio-concurrente.spec.ts` |
| RF-10 Información pública | HU-08 | QA-02 | DA-03 | ADR-006 | `consultar-negocio.ts` | `consultar-negocio.spec.ts`, `tests/integration/negocios/consulta.e2e-spec.ts` |

Métrica y evidencia comunes: cobertura por módulo en `reports/quality/coverage/resumen-cobertura.md` (usuarios 97,56 % de líneas, negocios 99,01 %, productos 99,09 % en la ejecución registrada) y suite completa en `reports/quality/summary/jest-resultados.json`.

## 4. Elementos sin relación clara y qué se hizo

| # | Hallazgo | Estado |
|---|----------|--------|
| 1 | `requisitos/04-atributos-de-calidad.md` lista Mantenibilidad, Trazabilidad y Usabilidad pero **solo define RNF-01 a RNF-18** (hasta Consistencia); no hay RNF para QA-03, QA-04 ni QA-05 | **Registrado.** No se inventaron RNF; los QA-03 a QA-05 se justifican con DA-06, ADR-002/ADR-009 y SDD §5.6 |
| 2 | `requisitos/05-drivers-arquitectonicos.md` define en detalle DA-01 a DA-05; DA-06 a DA-08 solo figuran en la tabla | **Registrado.** DA-06 se detalla en SDD §5.6 y §7.3 |
| 3 | El SDD anterior (§17.3 y §19.2) tenía dos tablas driver → ADR inconsistentes entre sí; una de sus relaciones, DA-08 → ADR-007/ADR-008, no está respaldada por ningún ADR | **Resuelto**: matriz oficial en [SDD §6](../SDD/SDD.md), tomada de lo que declara cada ADR. DA-08 queda sin ADR (**PENDIENTE**) |
| 4 | QA-05 (Interoperabilidad) no tiene driver | **Registrado** como atributo derivado del contrato REST |
| 5 | Bloques de código sin cerrar en SDD (17), `requisitos/02`, `04`, `05`, `docs/propuesta/01`, `enfoque-arquitectonico`, `estilo-arquitectonico` y en los diagramas | **Corregido** (cierres añadidos; diagramas rehechos) |
| 6 | Los diagramas mostraban los 12 módulos del SDD como si existieran | **Corregido**: ahora distinguen `IMPLEMENTADO` de `PLANIFICADO` |
| 7 | `PoliticaAcceso.permitir` tiene complejidad ciclomática 33 | **Registrado** como deuda de mantenibilidad (ver atributos-de-calidad.md §4.3) |
