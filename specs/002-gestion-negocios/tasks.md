---

description: "Tareas de implementación: Gestión de negocios"
---

# Tasks: Gestión de negocios

**Input**: Documentos de diseño en `/specs/002-gestion-negocios/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/negocios-api.md](contracts/negocios-api.md), [quickstart.md](quickstart.md), [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md) y la funcionalidad [001](../001-usuarios-autenticacion-roles/tasks.md) ya implementada

**Tests**: Obligatorios por el Principio VIII de la constitución. Cada criterio de aceptación de HU-05 a HU-08 tiene al menos una prueba, incluidos los casos negativos de rol y pertenencia con dos negocios reales (SC-002) y la concurrencia del registro (FR-004) y de la actualización (caso límite de la spec). Escribir las pruebas primero y verificar que fallan antes de implementar.

**Organization**: Tareas agrupadas por historia de usuario. La ampliación de la política de acceso, el dominio del negocio y la persistencia están en la fase fundacional porque los casos de uso de todas las historias los usan.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede ejecutar en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario a la que pertenece (US1 a US4)
- Todas las rutas son relativas a la raíz del repositorio

## Path Conventions

Se añade el módulo `negocios` al backend existente (`backend/`). Capas dentro del módulo (ADR-002): `dominio/`, `aplicacion/`, `infraestructura/`, `presentacion/`. Prefijos abreviados en las descripciones: `NEG = backend/src/modules/negocios`, `USR = backend/src/modules/usuarios`. Los casos de uso y los puertos de `NEG` no importan NestJS ni TypeORM (solo `NEG/negocios.module.ts`, `infraestructura/` y `presentacion/`). Un módulo solo importa de otro a través de su `index.ts`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparar el proyecto para un módulo nuevo

- [X] T001 Añadir `negocios` a la lista `MODULOS` de `backend/eslint.config.mjs` y comprobar con una importación temporal que la regla de importaciones entre módulos rechaza que `usuarios` o `auditoria` importen archivos internos de `negocios` y viceversa, y la acepta por `index.ts` (Principios III y IV, ADR-001)
- [X] T002 [P] Crear la estructura de directorios `NEG/{dominio,aplicacion/puertos,infraestructura,presentacion/dto}`, `backend/tests/unit/negocios/{dominio,aplicacion,soporte}` y `backend/tests/integration/negocios/` (plan.md)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Política de acceso ampliada, dominio del negocio, persistencia y cableado que necesitan todas las historias

**⚠️ CRITICAL**: Ninguna historia puede empezar hasta completar esta fase

### Tests (escribir primero; deben fallar)

- [X] T003 [P] Ampliar `backend/tests/unit/usuarios/dominio/politica-acceso.spec.ts` con las operaciones `REGISTRAR_NEGOCIO`, `ACTUALIZAR_NEGOCIO`, `CAMBIAR_ESTADO_NEGOCIO` y `CONSULTAR_NEGOCIO`: sin actor → `SIN_SESION`; registrar solo `NEGOCIO_VENDEDOR` (otros roles → `ROL`); actualizar y cambiar estado: rol distinto → `ROL`, negocio ajeno o actor sin negocio → `PERTENENCIA`, negocio propio permitido; consultar permitido para cualquier rol y cualquier negocio, incluido un Negocio/Vendedor con su propio negocio X que consulta el negocio Y (`CONSULTAR_NEGOCIO` está exenta de la regla genérica de pertenencia, FR-010); las operaciones de la funcionalidad 001 no cambian (FR-013, FR-014, SC-002, SC-003)
- [X] T004 [P] Pruebas unitarias del dominio `Negocio` en `backend/tests/unit/negocios/dominio/negocio.spec.ts`: registro (nombre obligatorio de 1 a 120 caracteres, límites de descripción 1000, categoría 80, horario 200, contacto 200, texto opcional vacío equivale a nulo, estado inicial `ACTIVO`, ubicación nula); actualización parcial (solo los campos enviados, un dato inválido no cambia nada, el nombre no puede quedar vacío); ubicación (hasta 300 caracteres, nula o vacía la elimina); cambio de estado idempotente; vista pública sin identificador del responsable (FR-002, FR-005 a FR-009, FR-011)

### Implementation

- [X] T005 Implementar en `USR/dominio/politica-acceso.ts` las cuatro operaciones nuevas con las reglas de [data-model.md](data-model.md), sin alterar las existentes; la regla genérica de pertenencia por negocio se aplica antes en todas las operaciones excepto `CONSULTAR_NEGOCIO` (research.md §3) (depende de T003)
- [X] T006 [P] Exportar `MotivoRechazo` y `TipoEventoSeguridad` desde `USR/index.ts` para que Negocios emita eventos con el mismo vocabulario sin importar archivos internos (plan.md)
- [X] T007 [P] Crear `NEG/dominio/estado-negocio.ts` (`ACTIVO`, `DESACTIVADO`) y `NEG/dominio/errores.ts` (`ErrorDeDominio`, `DatosInvalidos` con los campos a corregir, `NegocioNoEncontrado`, `UsuarioYaTieneNegocio`, `AccesoDenegado` con motivo, `SesionInvalida`)
- [X] T008 Implementar la entidad de dominio `Negocio` (registrar, reconstruir, actualización parcial de información, cambio de ubicación, cambio de estado idempotente y vista pública) en `NEG/dominio/negocio.ts` (depende de T004, T007)
- [X] T009 [P] Crear los puertos `NegocioRepositorio` (`guardar` que lanza `UsuarioYaTieneNegocio` si el responsable ya tiene negocio, `buscarPorId`, `buscarPorResponsable`, `actualizarCampos` que persiste solo las columnas modificadas) y `Reloj` en `NEG/aplicacion/puertos/negocio-repositorio.ts` y `NEG/aplicacion/puertos/reloj.ts`
- [X] T010 Crear en `NEG/aplicacion/acceso-negocio.ts` los auxiliares compartidos por los casos de uso: completar el `Actor` con el `negocioId` obtenido de `buscarPorResponsable`, consultar `PoliticaAcceso` (importada de `USR/index.ts`) y, si rechaza, registrar `ACCESO_RECHAZADO` con la operación y el motivo mediante `RegistroEventosSeguridad` (importado de `auditoria/index.ts`) y lanzar `SesionInvalida` (motivo `SIN_SESION`) o `AccesoDenegado`; la consulta pública pasa el negocio consultado como recurso y la política no le exige que sea el propio (FR-010, FR-013, FR-015; depende de T005, T006, T007, T009)
- [X] T011 Crear la migración `backend/migrations/1730000000004-CrearNegocios.ts`: tabla `negocios` con `responsable_id uuid NOT NULL UNIQUE` sin clave foránea, restricción de valores de `estado`, columnas de información y ubicación, y marcas de tiempo (data-model.md, research.md §10)
- [X] T012 [P] Crear la entidad TypeORM `NEG/infraestructura/negocio.entidad.ts`, el repositorio `NEG/infraestructura/negocio-repositorio.typeorm.ts` (la violación de unicidad del responsable se traduce a `UsuarioYaTieneNegocio`) y el reloj `NEG/infraestructura/reloj-sistema.ts` (depende de T009, T011)
- [X] T013 [P] Crear el filtro de errores de dominio `NEG/presentacion/filtro-errores-negocio.ts` que traduce `DatosInvalidos` → 400 (con los campos), `UsuarioYaTieneNegocio` → 409, `SesionInvalida` → 401, `AccesoDenegado` → 403 y `NegocioNoEncontrado` → 404, sin datos internos (FR-014; depende de T007)
- [X] T014 Crear `NEG/negocios.module.ts` (importa `UsuariosModule` y `AuditoriaModule` solo por sus `index.ts`, registra la entidad, el repositorio y el reloj), `NEG/index.ts` exportando solo `NegociosModule`, y registrar el módulo en `backend/src/app.module.ts` importándolo solo por `NEG/index.ts` (depende de T012, T013)
- [X] T015 [P] Crear el soporte de pruebas: sustituir también el reloj de Negocios en `backend/tests/integration/soporte/aplicacion.ts`; `backend/tests/integration/soporte/negocios.ts` con `NEGOCIO_VALIDO` y un auxiliar que crea un usuario Negocio/Vendedor con sesión y su negocio; y `backend/tests/unit/negocios/soporte/dobles.ts` con `NegocioRepositorioMemoria` (misma regla de unicidad por responsable) reutilizando `AuditoriaEnMemoria`
- [X] T016 Prueba de integración del repositorio en `backend/tests/integration/negocios/repositorio.spec.ts`: guardar y recuperar por id y por responsable, unicidad del responsable → `UsuarioYaTieneNegocio`, y `actualizarCampos` modifica solo las columnas indicadas (depende de T012, T014, T015)

**Checkpoint**: Base lista; las historias pueden comenzar

---

## Phase 3: User Story 1 - Registrar un negocio (Priority: P1) 🎯 MVP — HU-05

**Goal**: Un usuario Negocio/Vendedor registra su negocio, que queda activo y asociado a él; un segundo registro del mismo usuario se rechaza. Cubre HU-05 (RF-06, FR-001 a FR-005, FR-014, FR-015).

**Independent Test**: iniciar sesión como Negocio/Vendedor, registrar un negocio y comprobar `201`, estado `ACTIVO` y asociación; intentar registrar otro (409) y registrar con un Cliente (403) (escenarios 1 a 5 de quickstart.md).

### Tests for User Story 1 ⚠️

> Escribir primero; deben fallar antes de implementar

- [X] T017 [P] [US1] Pruebas unitarias de `RegistrarNegocio` con puertos simulados en `backend/tests/unit/negocios/aplicacion/registrar-negocio.spec.ts`: Negocio/Vendedor crea el negocio `ACTIVO` asociado a su usuario; segundo negocio → `UsuarioYaTieneNegocio` sin cambiar el primero; datos inválidos → `DatosInvalidos` sin crear; Cliente → `AccesoDenegado` con motivo `ROL` y evento `ACCESO_RECHAZADO`; sin actor → `SesionInvalida` con motivo `SIN_SESION` (HU-05 CA-01 y CA-02)
- [X] T018 [P] [US1] Prueba de integración de `POST /negocios` en `backend/tests/integration/negocios/registro.e2e-spec.ts` (escenarios 1 a 4: éxito con estado `ACTIVO` y respuesta sin identificador del responsable, `400` por nombre vacío, largo excedido o campos no declarados como `estado`, `ubicacion` o `responsableId`, `401` sin sesión indicando que se requiere iniciar sesión, `403` para Cliente indicando que no tiene permiso, `409` para el segundo negocio)
- [X] T019 [P] [US1] Prueba de concurrencia: varias solicitudes simultáneas de registro del mismo usuario crean exactamente un negocio, en `backend/tests/concurrency/registro-negocio-concurrente.spec.ts` (escenario 5, FR-004)

### Implementation for User Story 1

- [X] T020 [US1] Implementar el caso de uso `RegistrarNegocio` (política con `REGISTRAR_NEGOCIO`, comprobación previa de negocio existente, creación del `Negocio`, guardado) en `NEG/aplicacion/registrar-negocio.ts` (depende de T008, T010)
- [X] T021 [P] [US1] Crear el DTO de registro de negocio con validación de forma, que rechaza con 400 los campos no declarados, en `NEG/presentacion/dto/registro-negocio.dto.ts`
- [X] T022 [US1] Crear `NEG/presentacion/negocios.controller.ts` con `POST /negocios` (`GuardiaAutenticacion` y `GuardiaRoles` con `@Roles(NEGOCIO_VENDEDOR)` como primera barrera, filtro de errores, respuesta `201` con la representación del negocio) y registrar `RegistrarNegocio` y el controlador en `NEG/negocios.module.ts` (depende de T014, T020, T021)

**Checkpoint**: US1 completa y verificable por sí sola (MVP)

---

## Phase 4: User Story 2 - Consultar la información pública de un negocio (Priority: P1) — HU-08

**Goal**: Cualquier usuario autenticado, en particular un Cliente, consulta la información pública de un negocio con su estado y su ubicación cuando existe, sin datos del responsable. Cubre HU-08 (RF-10, RF-08, FR-009 a FR-012).

**Independent Test**: con un negocio registrado (con y sin ubicación, activo y desactivado), consultar como Cliente y comprobar los datos devueltos, `404` si no existe y `401` sin sesión (escenarios 6 a 9 de quickstart.md).

### Tests for User Story 2 ⚠️

- [X] T023 [P] [US2] Pruebas unitarias de `ConsultarNegocio` en `backend/tests/unit/negocios/aplicacion/consultar-negocio.spec.ts`: permitido a cualquier rol autenticado, incluido un Negocio/Vendedor que consulta el negocio de otro; ubicación nula si no se registró; un negocio desactivado se devuelve con su estado; identificador inexistente o con formato inválido → `NegocioNoEncontrado`; sin actor → `SesionInvalida`; la vista nunca incluye el responsable (HU-08 CA-01 y CA-02)
- [X] T024 [P] [US2] Prueba de integración de `GET /negocios/{id}` en `backend/tests/integration/negocios/consulta.e2e-spec.ts` (escenarios 6 a 9: `200` para Cliente y para un Negocio/Vendedor con negocio propio que consulta el de otro, con y sin ubicación, la respuesta no contiene `responsableId`, correo ni rol, `404` para inexistente e identificador inválido, `401` sin sesión, negocio desactivado consultable con `DESACTIVADO`)

### Implementation for User Story 2

- [X] T025 [US2] Implementar el caso de uso `ConsultarNegocio` (política con `CONSULTAR_NEGOCIO`, búsqueda por id y proyección pública) en `NEG/aplicacion/consultar-negocio.ts` (depende de T008, T010)
- [X] T026 [US2] Añadir `GET /negocios/:id` (solo `GuardiaAutenticacion`) a `NEG/presentacion/negocios.controller.ts` y registrar `ConsultarNegocio` en `NEG/negocios.module.ts` (depende de T022, T025)

**Checkpoint**: US1 y US2 funcionan; el negocio registrado se puede consultar de punta a punta

---

## Phase 5: User Story 3 - Actualizar la información y la ubicación del negocio (Priority: P2) — HU-06

**Goal**: El responsable actualiza la información de su negocio y registra o modifica su ubicación; nadie puede modificar un negocio ajeno. Cubre HU-06 (RF-07, RF-08, FR-006, FR-007, FR-013).

**Independent Test**: con dos Negocio/Vendedor con sus negocios, A actualiza su información y ubicación (se ve en la consulta); lo mismo sobre el negocio de B se rechaza con `403` y B no cambia (escenarios 10 a 16 de quickstart.md).

### Tests for User Story 3 ⚠️

- [X] T027 [P] [US3] Pruebas unitarias de `ActualizarNegocio` y `RegistrarUbicacion` en `backend/tests/unit/negocios/aplicacion/actualizar-negocio.spec.ts`: el responsable actualiza solo los campos enviados; dato inválido no cambia nada; negocio ajeno → `AccesoDenegado` con motivo `PERTENENCIA` y evento; actor sin negocio propio → `PERTENENCIA`; Cliente → `ROL`; negocio inexistente → `AccesoDenegado` (no revela existencia); ubicación registrada, modificada y eliminada; ubicación de más de 300 caracteres conserva la anterior; un campo opcional enviado vacío o `null` queda sin dato y el nombre vacío es inválido; un negocio desactivado se puede editar sin cambiar su estado (HU-06 CA-01 a CA-03)
- [X] T028 [P] [US3] Prueba de integración de `PATCH /negocios/{id}` y `PUT /negocios/{id}/ubicacion` en `backend/tests/integration/negocios/actualizacion.e2e-spec.ts` con dos negocios reales (escenarios 10 a 16: `200` con cambio visible en la consulta, actualización parcial, `400` con datos inválidos, nombre vacío o campos no declarados y negocio sin cambios, campo opcional enviado vacío o `null` que queda sin dato y demás campos intactos, `403` al actualizar o ubicar un identificador de negocio inexistente (igual que uno ajeno), ubicación guardada y visible, `400` por ubicación demasiado larga, `403` al intentar con el negocio del otro responsable y el otro negocio intacto, `403` para Cliente, `401` sin sesión, edición permitida con negocio desactivado)
- [X] T029 [P] [US3] Prueba de concurrencia de la actualización del mismo negocio en `backend/tests/concurrency/actualizacion-negocio-concurrente.spec.ts`: dos `PATCH` simultáneos sobre campos distintos conservan ambos cambios; dos sobre el mismo campo terminan sin error y queda uno de los dos valores válidos; el negocio nunca queda corrupto (caso límite de la spec, research.md §7, quickstart escenario 22)

### Implementation for User Story 3

- [X] T030 [P] [US3] Implementar el caso de uso `ActualizarNegocio` (política con `ACTUALIZAR_NEGOCIO`, actualización parcial y persistencia de las columnas modificadas) en `NEG/aplicacion/actualizar-negocio.ts` (depende de T008, T010)
- [X] T031 [P] [US3] Implementar el caso de uso `RegistrarUbicacion` (política con `ACTUALIZAR_NEGOCIO`, validación y persistencia de la ubicación) en `NEG/aplicacion/registrar-ubicacion.ts` (depende de T008, T010)
- [X] T032 [P] [US3] Crear los DTO `NEG/presentacion/dto/actualizar-negocio.dto.ts` y `NEG/presentacion/dto/ubicacion.dto.ts`, que rechazan con 400 los campos no declarados
- [X] T033 [US3] Añadir `PATCH /negocios/:id` y `PUT /negocios/:id/ubicacion` (con `GuardiaAutenticacion`, `GuardiaRoles` y `@Roles(NEGOCIO_VENDEDOR)`) a `NEG/presentacion/negocios.controller.ts` y registrar `ActualizarNegocio` y `RegistrarUbicacion` en `NEG/negocios.module.ts` (depende de T026, T030, T031, T032)

**Checkpoint**: US1 a US3 funcionan de forma independiente

---

## Phase 6: User Story 4 - Activar o desactivar temporalmente el negocio (Priority: P2) — HU-07

**Goal**: El responsable activa o desactiva su negocio; el estado es consultable; nadie cambia el estado de un negocio ajeno. Cubre HU-07 (RF-09, FR-005, FR-008, FR-009, FR-013).

**Independent Test**: desactivar y reactivar el negocio propio y verificar el estado en la consulta; pedir el estado actual no falla; el responsable de otro negocio no puede cambiarlo (escenarios 17 a 19 de quickstart.md).

### Tests for User Story 4 ⚠️

- [X] T034 [P] [US4] Pruebas unitarias de `CambiarEstadoNegocio` en `backend/tests/unit/negocios/aplicacion/cambiar-estado-negocio.spec.ts`: activar y desactivar el negocio propio; pedir el estado actual no cambia nada ni falla; negocio ajeno → `PERTENENCIA` con evento y estado intacto; Cliente → `ROL`; sin actor → `SIN_SESION`; negocio inexistente → `AccesoDenegado` (igual que uno ajeno); valor de estado inválido → `DatosInvalidos` (HU-07 CA-01 y CA-02)
- [X] T035 [P] [US4] Prueba de integración de `PUT /negocios/{id}/estado` en `backend/tests/integration/negocios/estado.e2e-spec.ts` (escenarios 17 a 19: desactivar y reactivar con el estado visible en `GET`, estado repetido `200` sin cambios, `400` por valor inválido, `403` al cambiar el estado del negocio de otro responsable y el otro intacto, `403` para un identificador inexistente (escenario 23), `403` para Cliente, `401` sin sesión, negocio desactivado consultable y editable sin cambiar su estado)

### Implementation for User Story 4

- [X] T036 [US4] Implementar el caso de uso `CambiarEstadoNegocio` (política con `CAMBIAR_ESTADO_NEGOCIO`, fijar el estado indicado de forma idempotente y persistir) en `NEG/aplicacion/cambiar-estado-negocio.ts` (depende de T008, T010)
- [X] T037 [P] [US4] Crear el DTO `NEG/presentacion/dto/estado.dto.ts` con el valor de estado y validación de forma
- [X] T038 [US4] Añadir `PUT /negocios/:id/estado` (con `GuardiaAutenticacion`, `GuardiaRoles` y `@Roles(NEGOCIO_VENDEDOR)`) a `NEG/presentacion/negocios.controller.ts` y registrar `CambiarEstadoNegocio` en `NEG/negocios.module.ts` (depende de T033, T036, T037)

**Checkpoint**: Las cuatro historias funcionan de forma independiente

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificaciones transversales y documentación (Principios VIII y X)

- [X] T039 [P] Prueba de integración de eventos de seguridad en `backend/tests/integration/negocios/eventos-seguridad.e2e-spec.ts` (escenario 21: existen `ACCESO_RECHAZADO` con usuario cuando existe, operación, motivo y fecha y hora para sin sesión, rol y pertenencia en registrar, actualizar, ubicar y cambiar estado; ninguno contiene datos del responsable más allá de su identificador) (FR-015)
- [X] T040 [P] Prueba de integración de cambio de rol del responsable en `backend/tests/integration/negocios/cambio-rol-responsable.e2e-spec.ts` (escenario 20: un Administrador cambia el rol de un responsable, su siguiente intento de gestionar el negocio es `403` y el negocio conserva datos, estado y asociación) (FR-016)
- [X] T041 [P] Verificar que `requisitos/03-requisitos-funcionales.md` (RF-06 a RF-10) y `analisis-del-sistema/01-historias-de-usuario.md` (HU-05 a HU-08) siguen coincidiendo con lo implementado y probado: negocio activo al registrarse, un negocio por usuario, ubicación como dirección en texto, negocio desactivado consultable con su estado; corregirlos o registrar lo pendiente si difieren (Principio X)
- [X] T042 [P] Verificar que `docs/SDD/SDD.md` (§11.2), `arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md` y `specs/001-usuarios-autenticacion-roles/spec.md` (FR-010, supuesto sobre aislamiento) siguen coherentes con la política ampliada y la asociación usuario–negocio; añadir a las reglas complementarias de ADR-006 las operaciones de negocio y corregir lo que difiera (Principio X)
- [X] T043 Auditoría de seguridad: verificar que ninguna respuesta, evento ni registro técnico del módulo incluya el identificador del responsable (salvo el usuario responsable de un evento), credenciales ni datos del usuario, y que un `403` sobre un negocio inexistente es indistinguible de uno ajeno (FR-011, research.md §8)
- [X] T044 Ejecutar la comprobación de dependencias entre capas y entre módulos (reglas de T001) sobre todo `backend/src/` y corregir cualquier violación (Principios III y IV)
- [X] T045 Ejecutar la suite completa de `backend/` (unitarias, integración y concurrencia de las funcionalidades 001 y 002), el lint, el formato y la compilación, y corregir cualquier regresión de 001 causada por la ampliación de la política
- [X] T046 Ejecutar la validación de `quickstart.md` completa (23 escenarios), comprobar SC-001 a SC-006 (SC-001 y SC-005 en cuanto a tiempos, de forma manual con el servicio en marcha) y completar en él los comandos concretos que falten

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup; bloquea todas las historias.
- **User Stories (Phase 3 a 6)**: dependen de Foundational.
- **Polish (Phase 7)**: depende de las historias deseadas.

### User Story Dependencies

- **US1 (P1)**: empieza tras Foundational; no depende de otras historias. Crea el controlador `negocios.controller.ts`.
- **US2 (P1)**: empieza tras Foundational. Sus pruebas de integración necesitan negocios registrados, por lo que usan el auxiliar de T015 (que registra por la API de US1), así que conviene terminar US1 primero.
- **US3 (P2)** y **US4 (P2)**: usan el controlador y el módulo creados en US1 y US2; sus casos de uso, DTO y pruebas no comparten archivos entre sí, pero el controlador y el módulo se editan en orden (T022 → T026 → T033 → T038).

### Within Each User Story

- Las pruebas se escriben primero y deben fallar.
- Dominio → puertos → repositorio → casos de uso → controlador → cableado.
- Historia completa antes de pasar a la siguiente prioridad.

### Parallel Opportunities

- En Setup: T002.
- En Foundational: T003 y T004 (pruebas), T006, T007, T009, T012, T013, T015.
- En US1: T017, T018 y T019; T021.
- En US2: T023 y T024.
- En US3: T027, T028 y T029; T030, T031 y T032.
- En US4: T034 y T035; T037.
- En Polish: T039 a T042.

---

## Parallel Example: User Story 3

```text
# Pruebas de US3 en paralelo (archivos distintos):
T027 actualizar-negocio.spec.ts · T028 actualizacion.e2e-spec.ts · T029 actualizacion-negocio-concurrente.spec.ts

# Casos de uso y DTO de US3 en paralelo:
T030 actualizar-negocio.ts · T031 registrar-ubicacion.ts · T032 actualizar-negocio.dto.ts y ubicacion.dto.ts
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detenerse y validar**: escenarios 1 a 5 de quickstart.md.

### Incremental Delivery

1. Setup + Foundational → política ampliada, dominio y persistencia listos.
2. US1 → registro del negocio (MVP).
3. US2 → consulta pública (cierra el recorrido registrar → consultar).
4. US3 → actualización y ubicación con aislamiento entre negocios.
5. US4 → activar y desactivar.
6. Polish → eventos, documentación y validación completa.

### Notas

- Cada tarea referencia su HU/RF/FR; cada commit de implementación debe citar al menos uno (Principio II).
- No implementar nada fuera del alcance de spec.md (listado y búsqueda de negocios, gestión por el Administrador, baja de negocios, productos, ruta `/negocios/yo`).
- Las tareas de pruebas de las funcionalidades ya implementadas (001) no se repiten; T003 y T045 protegen que sigan pasando.

---

## Phase 8: Convergence

**Purpose**: Brechas detectadas por `/speckit-converge` entre lo especificado y lo implementado.

- [X] T047 [US4] Corregir la carrera de lectura desactualizada en `CambiarEstadoNegocio`: persistir siempre el estado solicitado (sin depender de que el negocio leído ya lo tuviera) y responder con la vista releída del repositorio, de modo que el negocio quede en el estado indicado aunque otro cambio simultáneo lo haya modificado después de leerlo; en `NEG/dominio/negocio.ts`, `NEG/aplicacion/cambiar-estado-negocio.ts` y `NEG/infraestructura/negocio-repositorio.typeorm.ts`, conservando que pedir el estado que ya tiene no falla ni cambia la fecha de actualización per FR-008 (partial)
- [X] T048 [US4] Añadir las pruebas del caso: una unitaria en `backend/tests/unit/negocios/aplicacion/cambiar-estado-negocio.spec.ts` con un repositorio que devuelve una lectura desactualizada (el estado ya cambió en la base) y verifica que se persiste el estado pedido y que la respuesta coincide con lo persistido; y una de concurrencia en `backend/tests/concurrency/estado-negocio-concurrente.spec.ts` con solicitudes simultáneas ACTIVO y DESACTIVADO que terminan sin error, dejan un estado válido y cuyas respuestas son coherentes con él, además de comprobar que repetir el mismo estado no cambia la fecha de actualización per FR-008, quickstart escenario 18 (partial)
