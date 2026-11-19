---

description: "Tareas de implementación: Usuarios, autenticación y control de acceso por roles"
---

# Tasks: Usuarios, autenticación y control de acceso por roles

**Input**: Documentos de diseño en `/specs/001-usuarios-autenticacion-roles/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/usuarios-api.md](contracts/usuarios-api.md), [quickstart.md](quickstart.md), [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md)

**Tests**: Obligatorios por el Principio VIII de la constitución. Cada criterio de aceptación de HU-01 a HU-04 tiene al menos una prueba, incluidos los casos negativos de autorización y la concurrencia. Escribir las pruebas primero y verificar que fallan antes de implementar.

**Organization**: Tareas agrupadas por historia de usuario para implementarlas y probarlas de forma independiente. La política de acceso (`PoliticaAcceso`) está en la fase fundacional porque la consultan los casos de uso de todas las historias.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede ejecutar en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario a la que pertenece (US1, US2, US3)
- Todas las rutas son relativas a la raíz del repositorio

## Path Conventions

Aplicación backend única en `backend/` (ver plan.md). Capas dentro de cada módulo (ADR-002): `dominio/`, `aplicacion/`, `infraestructura/`, `presentacion/`. Prefijos abreviados en las descripciones: `USR = backend/src/modules/usuarios`, `AUD = backend/src/modules/auditoria`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización del proyecto y estructura básica

- [X] T001 Crear el proyecto NestJS en `backend/` (TypeScript 5.x, Node.js 22 LTS) con `package.json`, `tsconfig.json`, `backend/src/main.ts` y `backend/src/app.module.ts`, y la estructura de directorios del plan (ADR-009)
- [X] T002 [P] Configurar ESLint y Prettier en `backend/eslint.config.mjs` y `backend/.prettierrc`
- [X] T003 [P] Configurar Jest para unitarias, integración y concurrencia en `backend/jest.config.ts` y scripts `test:unit`, `test:integration`, `test:concurrency` en `backend/package.json`
- [X] T004 [P] Crear la configuración por entorno en `backend/src/config/configuracion.ts` y `backend/.env.example` (conexión a PostgreSQL, inactividad 30 min, 5 intentos y bloqueo de 15 min, correo y contraseña del primer Administrador)
- [X] T005 [P] Añadir reglas ESLint `no-restricted-imports` en `backend/eslint.config.mjs` que impidan (a) que `dominio/` importe NestJS, TypeORM o argon2, (b) que `aplicacion/` importe `infraestructura/` o `presentacion/`, y (c) que un módulo importe archivos de otro módulo salvo su `index.ts`. La regla (c) aplica a todo `backend/src/modules/**`, incluido `AppModule`: el cableado importa cada módulo a través de su `index.ts` (que exporta su módulo NestJS y su contrato público), por lo que no necesita excepciones (Principios III y IV, ADR-001, ADR-002)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestructura, política de acceso y piezas del dominio que necesitan todas las historias

**⚠️ CRITICAL**: Ninguna historia puede empezar hasta completar esta fase

- [X] T006 Configurar la conexión a PostgreSQL y el marco de migraciones con TypeORM en `backend/src/infraestructura/base-datos.module.ts` y `backend/src/infraestructura/data-source.ts`
- [X] T007 [P] Crear el enum `Rol` (`CLIENTE`, `NEGOCIO_VENDEDOR`, `REPARTIDOR`, `ADMINISTRADOR`) en `USR/dominio/rol.ts` (FR-007)
- [X] T008 [P] Crear el tipo `Actor` (`usuarioId`, `rol`, `negocioId` opcional para pruebas de pertenencia) en `USR/dominio/actor.ts`
- [X] T009 [P] Crear el puerto `Reloj` en `USR/aplicacion/puertos/reloj.ts` y su implementación en `USR/infraestructura/reloj-sistema.ts` (permite simular el paso del tiempo en pruebas)
- [X] T010 [P] Crear en el módulo de auditoría el contrato genérico `EventoSeguridad` y el puerto `RegistroEventosSeguridad` en `AUD/aplicacion/puertos/registro-eventos-seguridad.ts`, expuestos por `AUD/index.ts`; `auditoria` no depende de `usuarios` (FR-013)
- [X] T011 [P] Definir en `USR/dominio/eventos-seguridad.ts` los tipos de evento del módulo (`USUARIO_REGISTRADO`, `SESION_INICIADA`, `SESION_CERRADA`, `ACCESO_RECHAZADO`, `BLOQUEO_TEMPORAL`, `ROL_CAMBIADO`, `PERFIL_ACTUALIZADO`) y los motivos de rechazo (`CREDENCIALES`, `SIN_SESION`, `ROL`, `PERTENENCIA`)
- [X] T012 [P] Pruebas unitarias de `PoliticaAcceso` en `backend/tests/unit/usuarios/dominio/politica-acceso.spec.ts`: sin autenticar, rol incorrecto, caso permitido para cada rol, perfil de otro usuario rechazado, actor Negocio/Vendedor del negocio X rechazado sobre un recurso del negocio Y (HU-04, FR-006, FR-008, FR-010, SC-003). Escribirlas primero; deben fallar
- [X] T013 Implementar `PoliticaAcceso.permitir(actor, operación, recurso)` en el dominio, con las operaciones `CERRAR_SESION`, `CONSULTAR_PERFIL`, `MODIFICAR_PERFIL` y `CAMBIAR_ROL` y las reglas de pertenencia de data-model.md, en `USR/dominio/politica-acceso.ts` (depende de T007, T008, T012)
- [X] T014 Implementar el adaptador de `RegistroEventosSeguridad` con su migración y entidad en `AUD/infraestructura/` y `AUD/auditoria.module.ts`, sin guardar credenciales ni identificadores completos de sesión, y exportar `AuditoriaModule` desde `AUD/index.ts` para que otros módulos y `AppModule` lo importen solo por ese archivo (depende de T006, T010)
- [X] T015 [P] Crear el filtro global de excepciones en `backend/src/compartido/filtro-excepciones.ts` con mensajes claros y sin datos internos ni credenciales (FR-012)
- [X] T016 [P] Configurar en `backend/src/main.ts` cabeceras de seguridad, lectura de cookies y rechazo o redirección de solicitudes no HTTPS en entornos no locales (RNF-12)
- [X] T017 [P] Crear la entidad de dominio `Usuario` con normalización de correo, validación de contraseña (8 a 128 caracteres), nombre y teléfono, en `USR/dominio/usuario.ts` (depende de T007)
- [X] T018 Crear el puerto `UsuarioRepositorio` en `USR/aplicacion/puertos/usuario-repositorio.ts` (depende de T017)
- [X] T019 Crear la migración, la entidad TypeORM (con restricción de unicidad del correo) y el repositorio de usuarios en `backend/migrations/` y `USR/infraestructura/usuario-repositorio.typeorm.ts` (depende de T006, T018)
- [X] T020 [P] Crear el soporte de pruebas de integración (base de datos limpia por prueba y reloj simulable) en `backend/tests/integration/soporte/`

**Checkpoint**: Base lista; las historias pueden comenzar

---

## Phase 3: User Story 1 - Registrarse e iniciar y cerrar sesión (Priority: P1) 🎯 MVP

**Goal**: Una persona nueva se registra (siempre como Cliente), inicia sesión, usa funcionalidades protegidas y cierra sesión; la sesión vence por inactividad y hay bloqueo temporal por intentos fallidos. Cubre HU-01, HU-02 (RF-01, RF-02, FR-001 a FR-004, FR-003b, FR-003c, FR-012 a FR-014).

**Independent Test**: registrar un usuario, iniciar sesión, consultar una ruta protegida, cerrar sesión y comprobar que la misma sesión ya no es aceptada (escenarios 1 a 11, 15, 22 y 23 de quickstart.md).

### Tests for User Story 1 (required by constitution Principle VIII) ⚠️

> Escribir primero; deben fallar antes de implementar

- [X] T021 [P] [US1] Pruebas unitarias de las reglas de `Usuario` (correo válido y normalizado, contraseña de 8 a 128, rol inicial `CLIENTE`) en `backend/tests/unit/usuarios/dominio/usuario.spec.ts` (HU-01, FR-002, FR-014)
- [X] T022 [P] [US1] Pruebas unitarias de vencimiento y renovación de `Sesion` por inactividad con reloj simulado en `backend/tests/unit/usuarios/dominio/sesion.spec.ts` (FR-003b)
- [X] T023 [P] [US1] Pruebas unitarias del bloqueo temporal de `IntentoAcceso` (5 fallos, 15 min, reinicio tras acierto, correo inexistente) en `backend/tests/unit/usuarios/dominio/intento-acceso.spec.ts` (FR-003c)
- [X] T024 [P] [US1] Pruebas unitarias de los casos de uso `RegistrarUsuario`, `IniciarSesion` (incluidos dos inicios que crean dos sesiones independientes), `CerrarSesion` y `ValidarSesion` con puertos simulados, incluida la emisión de eventos de seguridad, en `backend/tests/unit/usuarios/aplicacion/autenticacion.spec.ts` (HU-01, HU-02, FR-013)
- [X] T025 [P] [US1] Prueba de integración de `POST /auth/registro` (escenarios 1 a 4: éxito con rol Cliente, correo repetido 409, datos inválidos 400, cuerpo con campo de rol 400 sin crear el usuario) en `backend/tests/integration/usuarios/registro.e2e-spec.ts`
- [X] T026 [P] [US1] Prueba de integración de `POST` y `DELETE /auth/sesion` (escenarios 5 a 11, 15 y 22: acceso correcto, 401 genérico, cierre y reuso de cookie, vencimiento, renovación, bloqueo, correo inexistente indistinguible, rutas sin sesión, dos sesiones independientes) en `backend/tests/integration/usuarios/sesion.e2e-spec.ts`
- [X] T027 [P] [US1] Prueba de integración de seguridad de transporte (escenario 23: atributos `HttpOnly`, `Secure` y `SameSite=Lax` de la cookie; solicitud no HTTPS rechazada o redirigida fuera del entorno local) en `backend/tests/integration/usuarios/seguridad-transporte.e2e-spec.ts` (RNF-12)
- [X] T028 [P] [US1] Prueba de concurrencia: dos registros simultáneos con el mismo correo crean exactamente un usuario en `backend/tests/concurrency/registro-concurrente.spec.ts` (FR-002)

### Implementation for User Story 1

- [X] T029 [P] [US1] Crear la entidad de dominio `Sesion` con estados `ACTIVA`, `CERRADA`, `VENCIDA` y regla de inactividad en `USR/dominio/sesion.ts`
- [X] T030 [P] [US1] Crear la entidad de dominio `IntentoAcceso` con la regla de bloqueo temporal en `USR/dominio/intento-acceso.ts`
- [X] T031 [P] [US1] Crear los puertos `HashCredenciales`, `SesionRepositorio` e `IntentoAccesoRepositorio` en `USR/aplicacion/puertos/`
- [X] T032 [P] [US1] Implementar `HashCredenciales` con argon2id en `USR/infraestructura/hash-credenciales.argon2.ts` (ADR-006, ADR-009: credenciales aisladas en infraestructura)
- [X] T033 [US1] Crear migraciones, entidades TypeORM y repositorios de sesiones (guardando solo la huella del identificador) e intentos de acceso en `backend/migrations/` y `USR/infraestructura/` (depende de T029, T030, T031)
- [X] T034 [US1] Implementar el caso de uso `RegistrarUsuario` (rol `CLIENTE`, correo único, evento `USUARIO_REGISTRADO`) en `USR/aplicacion/registrar-usuario.ts` (depende de T011, T018, T031)
- [X] T035 [US1] Implementar el caso de uso `IniciarSesion` (verificación de credenciales, bloqueo temporal, respuesta idéntica ante fallo o bloqueo, cada inicio crea una sesión nueva, eventos `SESION_INICIADA`, `ACCESO_RECHAZADO` con motivo `CREDENCIALES` y `BLOQUEO_TEMPORAL`) en `USR/aplicacion/iniciar-sesion.ts` (depende de T029, T030, T031, T034)
- [X] T036 [US1] Implementar el caso de uso `CerrarSesion` (consulta `PoliticaAcceso` con `CERRAR_SESION`, evento `SESION_CERRADA`, y `ACCESO_RECHAZADO` si se rechaza) en `USR/aplicacion/cerrar-sesion.ts` (depende de T013, T031)
- [X] T037 [US1] Implementar el caso de uso `ValidarSesion` que verifica vencimiento, renueva la actividad y devuelve el `Actor` leyendo el rol vigente del usuario en cada solicitud, en `USR/aplicacion/validar-sesion.ts` (depende de T008, T031)
- [X] T038 [P] [US1] Crear los DTO de registro e inicio de sesión con validación de forma, que rechazan campos no declarados como `rol` con 400, en `USR/presentacion/dto/registro.dto.ts` y `USR/presentacion/dto/sesion.dto.ts`
- [X] T039 [US1] Crear la guardia de autenticación (cookie `HttpOnly`, `Secure`, `SameSite=Lax`) que invoca `ValidarSesion`, rechaza con 401 y emite `ACCESO_RECHAZADO` con motivo `SIN_SESION`, en `USR/presentacion/guardia-autenticacion.ts` (depende de T037)
- [X] T040 [US1] Implementar `AuthController` con `POST /auth/registro`, `POST /auth/sesion` y `DELETE /auth/sesion` según el contrato en `USR/presentacion/auth.controller.ts` (depende de T034, T035, T036, T038, T039)
- [X] T041 [US1] Cablear `UsuariosModule` con las implementaciones de los puertos en `USR/usuarios.module.ts`, crear `USR/index.ts` exportando `UsuariosModule`, `Actor`, `Rol`, `PoliticaAcceso` y la guardia de autenticación, y registrar el módulo en `backend/src/app.module.ts` importándolo solo por `USR/index.ts` (depende de T013, T014, T019, T032, T033, T039, T040)

**Checkpoint**: US1 completa y verificable por sí sola (MVP)

---

## Phase 4: User Story 2 - Acceder únicamente a lo que corresponde al rol (Priority: P1)

**Goal**: Cada operación se permite o rechaza según rol y pertenencia del recurso, aplicado en los casos de uso; solo el Administrador asigna roles, con las restricciones de FR-014b, y existe un mecanismo para el primer Administrador. Cubre HU-04 (RF-04, RF-05, RF-96, FR-007 a FR-011, FR-014, FR-014b, FR-015). La política de acceso en sí se implementa en la fase fundacional (T012, T013).

**Independent Test**: con un usuario de cada rol, intentar una operación permitida y una no permitida y comprobar el resultado; probar cambio de rol y sus restricciones (escenarios 16 a 20 de quickstart.md).

### Tests for User Story 2 (required by constitution Principle VIII) ⚠️

- [X] T042 [P] [US2] Pruebas unitarias de `CambiarRolUsuario` (solo Administrador, no sobre sí mismo, no quitar el último Administrador, eventos `ROL_CAMBIADO` y `ACCESO_RECHAZADO`) en `backend/tests/unit/usuarios/aplicacion/cambiar-rol.spec.ts` (FR-014, FR-014b)
- [X] T043 [P] [US2] Prueba de integración de roles (escenarios 16 a 20: permitida y no permitida por rol, no Administrador 403, cambio de rol efectivo en la siguiente solicitud, cambio propio 403, último Administrador 403) en `backend/tests/integration/usuarios/roles.e2e-spec.ts`
- [X] T044 [P] [US2] Prueba de concurrencia: dos Administradores se quitan el rol mutuamente a la vez; siempre queda al menos un Administrador, en `backend/tests/concurrency/cambio-rol-concurrente.spec.ts` (FR-014b)
- [X] T045 [P] [US2] Prueba de integración del script del primer Administrador (crea uno, rechaza una segunda ejecución, no usa el registro público) en `backend/tests/integration/usuarios/primer-administrador.spec.ts` (FR-015)

### Implementation for User Story 2

- [X] T046 [P] [US2] Crear el decorador `@Roles` y la guardia de roles como primera barrera (no sustituye la verificación del caso de uso; emite `ACCESO_RECHAZADO` con motivo `ROL`) en `USR/presentacion/roles.decorator.ts` y `USR/presentacion/guardia-roles.ts` (depende de T039)
- [X] T047 [US2] Añadir al puerto y al repositorio de usuarios una operación de cambio de rol transaccional que bloquea las filas de Administradores y verifica que quede al menos uno, en `USR/aplicacion/puertos/usuario-repositorio.ts` y `USR/infraestructura/usuario-repositorio.typeorm.ts` (depende de T019)
- [X] T048 [US2] Implementar el caso de uso `CambiarRolUsuario` consultando `PoliticaAcceso` y emitiendo `ROL_CAMBIADO` o `ACCESO_RECHAZADO` en `USR/aplicacion/cambiar-rol-usuario.ts` (depende de T013, T047)
- [X] T049 [US2] Implementar `PUT /usuarios/{id}/rol` (solo `ADMINISTRADOR`, 200/400/401/403/404) y el DTO correspondiente en `USR/presentacion/usuarios.controller.ts` y `USR/presentacion/dto/cambiar-rol.dto.ts` (depende de T046, T048)
- [X] T050 [US2] Crear el script `backend/scripts/crear-primer-administrador.ts` que, usando los casos de uso y puertos existentes y las variables de entorno, crea el primer Administrador y se rechaza si ya existe alguno (depende de T019, T034)
- [X] T051 [P] [US2] Ampliar `USR/index.ts` (creado en T041) para exportar también la guardia de roles y el decorador `@Roles`, de modo que los demás módulos solo consuman contratos públicos (ADR-006, ADR-001) (depende de T041, T046)

**Checkpoint**: US1 y US2 funcionan de forma independiente

---

## Phase 5: User Story 3 - Gestionar el perfil (Priority: P2)

**Goal**: Un usuario consulta y modifica la información básica de su propio perfil. Cubre HU-03 (RF-03, FR-005, FR-006).

**Independent Test**: iniciar sesión, consultar el perfil, modificarlo y comprobar el cambio; comprobar que la política rechaza el perfil de otro usuario y que las rutas solo operan sobre el perfil propio (escenarios 12 a 14 de quickstart.md).

### Tests for User Story 3 (required by constitution Principle VIII) ⚠️

- [X] T052 [P] [US3] Pruebas unitarias de `ObtenerPerfil` y `ActualizarPerfil` (consultan `PoliticaAcceso`, perfil ajeno rechazado con `ACCESO_RECHAZADO`, datos válidos, inválidos sin cambio, evento `PERFIL_ACTUALIZADO`, el correo y el rol no son editables) en `backend/tests/unit/usuarios/aplicacion/perfil.spec.ts` (HU-03, FR-006)
- [X] T053 [P] [US3] Prueba de integración de `GET` y `PATCH /usuarios/yo` (escenarios 12 a 14: sin credenciales en la respuesta, 200 y 400, rutas que operan solo sobre el usuario de la sesión, 401 sin sesión) en `backend/tests/integration/usuarios/perfil.e2e-spec.ts`

### Implementation for User Story 3

- [X] T054 [P] [US3] Implementar el caso de uso `ObtenerPerfil` (consulta `PoliticaAcceso` con `CONSULTAR_PERFIL`) en `USR/aplicacion/obtener-perfil.ts`
- [X] T055 [P] [US3] Implementar el caso de uso `ActualizarPerfil` (consulta `PoliticaAcceso` con `MODIFICAR_PERFIL`; nombre y teléfono; evento `PERFIL_ACTUALIZADO`) en `USR/aplicacion/actualizar-perfil.ts`
- [X] T056 [P] [US3] Crear el DTO de actualización de perfil en `USR/presentacion/dto/perfil.dto.ts`
- [X] T057 [US3] Implementar `PerfilController` con `GET /usuarios/yo` y `PATCH /usuarios/yo` (operan solo sobre el usuario de la sesión) en `USR/presentacion/perfil.controller.ts` y registrarlo en `USR/usuarios.module.ts` (depende de T039, T054, T055, T056)

**Checkpoint**: Las tres historias funcionan de forma independiente

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Mejoras transversales y documentación (Principios VIII y X)

- [X] T058 [P] Prueba de integración de eventos de seguridad (escenario 21: existen eventos con usuario cuando existe, fecha y hora para registro, inicio y cierre de sesión, rechazos por credenciales, sin sesión, rol y pertenencia, bloqueo, cambio de rol y perfil; ninguno contiene contraseñas) en `backend/tests/integration/usuarios/eventos-seguridad.e2e-spec.ts` (FR-013, FR-012)
- [X] T059 [P] Verificar que `requisitos/03-requisitos-funcionales.md` (RF-04, RF-93 y RF-96, ya actualizados) sigue coincidiendo con lo implementado: rol inicial Cliente, solo el Administrador asigna los demás roles, un Administrador no cambia su propio rol y siempre existe al menos uno (Principio X)
- [X] T060 [P] Verificar que `analisis-del-sistema/01-historias-de-usuario.md` (HU-01, HU-02, HU-04 y HU-57, ya actualizadas) sigue coincidiendo con los criterios implementados y probados
- [X] T061 [P] Verificar que `arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md`, `arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md` y `docs/SDD/SDD.md` (§10.1, §13, §6 y §18) siguen coherentes con lo implementado y corregirlos si difieren
- [X] T062 Auditoría de seguridad: verificar que ninguna respuesta, registro técnico ni evento incluya contraseñas, hashes ni identificadores completos de sesión, y que los mensajes de error no revelen si un correo existe (FR-012, FR-003c)
- [X] T063 Ejecutar la comprobación de dependencias entre capas y entre módulos (reglas de T005) sobre todo `backend/src/` y corregir cualquier violación (Principios III y IV)
- [X] T064 Ejecutar la validación de `quickstart.md` completa (23 escenarios), completar en él los comandos concretos y comprobar SC-001 a SC-006 (SC-001 y SC-006 de forma manual)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup; bloquea todas las historias.
- **User Stories (Phase 3+)**: dependen de Foundational.
- **Polish (Phase 6)**: depende de las historias deseadas.

### User Story Dependencies

- **US1 (P1)**: empieza tras Foundational; no depende de otras historias.
- **US2 (P1)**: empieza tras Foundational. La guardia de roles (T046) y las pruebas de integración usan la guardia y los casos de uso de US1 (T039, T037, T035); el cambio de rol, el repositorio y el script (T047 a T050) pueden desarrollarse en paralelo con US1.
- **US3 (P2)**: usa la guardia de autenticación de US1 (T039). Tiene su propio controlador (`perfil.controller.ts`), por lo que no comparte archivos con US2.

### Within Each User Story

- Las pruebas se escriben primero y deben fallar.
- Dominio → puertos → repositorios → casos de uso → controladores → cableado.
- Historia completa antes de pasar a la siguiente prioridad.

### Parallel Opportunities

- En Setup: T002 a T005.
- En Foundational: T007 a T012, T015, T016, T017 y T020.
- En US1: todas las pruebas T021 a T028; las entidades y puertos T029 a T032.
- En US2: pruebas T042 a T045; T046 y T051.
- En US3: pruebas T052 y T053; T054 a T056.
- En Polish: T058 a T061.

---

## Parallel Example: User Story 1

```text
# Pruebas de US1 en paralelo (archivos distintos):
T021 usuario.spec.ts · T022 sesion.spec.ts · T023 intento-acceso.spec.ts
T024 autenticacion.spec.ts · T025 registro.e2e-spec.ts · T026 sesion.e2e-spec.ts
T027 seguridad-transporte.e2e-spec.ts · T028 registro-concurrente.spec.ts

# Dominio y puertos de US1 en paralelo:
T029 sesion.ts · T030 intento-acceso.ts · T031 puertos · T032 hash-credenciales.argon2.ts
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detenerse y validar**: escenarios 1 a 11, 15, 22 y 23 de quickstart.md.

### Incremental Delivery

1. Setup + Foundational → base lista, política de acceso incluida.
2. US1 → registro, sesión, vencimiento y bloqueo (MVP).
3. US2 → guardia de roles, cambio de rol y primer Administrador.
4. US3 → perfil.
5. Polish → eventos, documentación y validación completa.

### Notas

- Cada tarea referencia su HU/RF/FR; cada commit de implementación debe citar al menos uno (Principio II).
- No implementar nada fuera del alcance de spec.md (recuperación de contraseña, verificación de correo, terceros, gestión completa de usuarios).

---

## Phase 7: Convergence

**Purpose**: Brechas detectadas por `/speckit-converge` entre lo especificado y lo implementado.

- [X] T065 [US1] Hacer atómico el conteo de fallos y el bloqueo temporal de `IntentoAcceso` (por ejemplo, actualización con incremento en SQL o transacción con `SELECT ... FOR UPDATE` sobre la fila del correo) en `USR/aplicacion/puertos/intento-acceso-repositorio.ts`, `USR/infraestructura/intento-acceso-repositorio.typeorm.ts` y `USR/aplicacion/iniciar-sesion.ts`, de modo que solicitudes de inicio de sesión simultáneas no evadan el límite de 5 intentos per FR-003c, Constitution VI (partial)
- [X] T066 [US1] Añadir una prueba de concurrencia en `backend/tests/concurrency/bloqueo-concurrente.spec.ts`: 20 inicios de sesión fallidos simultáneos para un mismo correo (registrado y no registrado) dejan el acceso bloqueado, y la contraseña correcta posterior se rechaza igual per FR-003c (partial)
- [X] T067 Hacer configurable la confianza en el proxy inverso (variable `CONFIANZA_PROXY` en `backend/src/config/configuracion.ts`, `backend/.env.example` y `backend/src/compartido/configurar-aplicacion.ts`), con valor por defecto que no confíe en `X-Forwarded-Proto`, y añadir una prueba en `backend/tests/integration/usuarios/seguridad-transporte.e2e-spec.ts` de que sin proxy de confianza una solicitud HTTP con esa cabecera falsificada se rechaza per RNF-12 (partial)
- [X] T068 Justificar la herramienta de desarrollo `backend/scripts/postgres-local.mjs` (`npm run bd:local`, dependencia `embedded-postgres`) en un apartado de `arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md`, o retirarla y documentar en `quickstart.md` otra forma de disponer de PostgreSQL per Constitution IX y X (unrequested)
