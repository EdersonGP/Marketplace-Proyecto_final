---

description: "Tareas de implementación: Gestión de productos"
---

# Tasks: Gestión de productos

**Input**: Documentos de diseño en `/specs/003-gestion-productos/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/productos-api.md](contracts/productos-api.md), [quickstart.md](quickstart.md), [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md) y las funcionalidades [001](../001-usuarios-autenticacion-roles/tasks.md) y [002](../002-gestion-negocios/tasks.md) ya implementadas

**Tests**: Obligatorios por el Principio VIII de la constitución. Cada criterio de aceptación de HU-09 a HU-12 tiene al menos una prueba, incluidos los casos negativos de rol y pertenencia con dos negocios reales (SC-002), la invariante «publicado exige precio» y la concurrencia de la actualización, del cambio de estado y de publicar frente a quitar el precio. Escribir las pruebas primero y verificar que fallan antes de implementar.

**Organization**: Tareas agrupadas por historia de usuario. La ampliación de la política de acceso, el contrato de Negocios, el dominio del producto y la persistencia están en la fase fundacional porque los casos de uso de todas las historias los usan. La consulta de gestión del propio producto (A-8, FR-013) se incluye en la historia 1 porque sin ella ningún criterio de aceptación es verificable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede ejecutar en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario a la que pertenece (US1 a US4)
- Todas las rutas son relativas a la raíz del repositorio

## Path Conventions

Se añade el módulo `productos` al backend existente (`backend/`). Capas dentro del módulo (ADR-002): `dominio/`, `aplicacion/`, `infraestructura/`, `presentacion/`. Prefijos abreviados en las descripciones: `PRO = backend/src/modules/productos`, `NEG = backend/src/modules/negocios`, `USR = backend/src/modules/usuarios`. Los casos de uso y los puertos de `PRO` no importan NestJS ni TypeORM (solo `PRO/productos.module.ts`, `infraestructura/` y `presentacion/`). Un módulo solo importa de otro a través de su `index.ts`.

Lista de categorías (aceptada por el usuario el 2026-11-04, constante del dominio, sin tabla ni endpoint): `ALIMENTOS`, `BEBIDAS`, `ROPA_Y_CALZADO`, `ELECTRONICA`, `HOGAR`, `SALUD_Y_BELLEZA`, `LIBROS_Y_PAPELERIA`, `JUGUETES`, `MASCOTAS`, `OTROS`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparar el proyecto para un módulo nuevo

- [X] T001 Añadir `productos` a la lista `MODULOS` de `backend/eslint.config.mjs` y comprobar con una importación temporal que la regla de importaciones entre módulos rechaza que `usuarios`, `negocios` o `auditoria` importen archivos internos de `productos` y viceversa, y la acepta por `index.ts` (Principios III y IV, ADR-001)
- [X] T002 [P] Crear la estructura de directorios `PRO/{dominio,aplicacion/puertos,infraestructura,presentacion/dto}`, `backend/tests/unit/productos/{dominio,aplicacion,soporte}` y `backend/tests/integration/productos/` (plan.md)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Política de acceso ampliada, contrato de Negocios, dominio del producto, persistencia y cableado que necesitan todas las historias

**⚠️ CRITICAL**: Ninguna historia puede empezar hasta completar esta fase

### Tests (escribir primero; deben fallar)

- [X] T003 [P] Ampliar `backend/tests/unit/usuarios/dominio/politica-acceso.spec.ts` con las operaciones `REGISTRAR_PRODUCTO`, `ACTUALIZAR_PRODUCTO`, `CAMBIAR_ESTADO_PRODUCTO`, `CAMBIAR_PUBLICACION_PRODUCTO` y `CONSULTAR_PRODUCTO`: sin actor → `SIN_SESION`; rol distinto de `NEGOCIO_VENDEDOR` → `ROL`; registrar permitido solo con `NEGOCIO_VENDEDOR` que tiene `negocioId` y `PERTENENCIA` si no lo tiene; las otras cuatro: recurso del negocio del actor permitido, de otro negocio o sin `negocioId` en el recurso (producto inexistente) → `PERTENENCIA`; las operaciones de las funcionalidades 001 y 002 no cambian (FR-014, FR-015, SC-002, SC-003)
- [X] T004 [P] Pruebas unitarias del dominio en `backend/tests/unit/productos/dominio/producto.spec.ts` y `backend/tests/unit/productos/dominio/precio.spec.ts`: registro (nombre obligatorio de 1 a 120 caracteres, descripción hasta 1000, texto opcional vacío equivale a nulo, estado inicial `ACTIVO`, `publicado` falso, precio y categoría opcionales); categoría solo de la lista predefinida y quitarla con nulo; `Precio` (cadenas `"12.50"`, `"0.01"`, `"999999.99"` válidas; `"0"`, `"-1"`, `"1.234"`, `"abc"`, `"1000000"`, vacío y números JSON inválidos); actualización parcial (solo los campos enviados, un dato inválido no cambia nada, el nombre no puede quedar vacío); no se puede publicar sin precio ni quitar el precio a un producto publicado; actividad y publicación independientes y cada una idempotente; actualizar no cambia estados y cambiarlos no cambia la información (FR-003 a FR-007, FR-010, FR-012)
- [X] T005 [P] Prueba unitaria de `ObtenerNegocioDelResponsable` en `backend/tests/unit/negocios/aplicacion/obtener-negocio-del-responsable.spec.ts`: devuelve el identificador del negocio del responsable, `null` si no tiene negocio, no devuelve datos del negocio ni del responsable (research §1)

### Implementation

- [X] T006 Implementar en `USR/dominio/politica-acceso.ts` las cinco operaciones nuevas con las reglas de [data-model.md](data-model.md) y [research.md](research.md) §2, sin alterar las existentes; la regla genérica de pertenencia por negocio ya se aplica a todas (depende de T003)
- [X] T007 Crear el caso de uso de solo lectura `NEG/aplicacion/obtener-negocio-del-responsable.ts` (usa `NegocioRepositorio.buscarPorResponsable`, devuelve solo el identificador), registrarlo y exportarlo en `NEG/negocios.module.ts` (`exports`) y exportarlo desde `NEG/index.ts` junto con `NegociosModule`, sin exponer nada más del módulo (research §1; depende de T005)
- [X] T008 [P] Crear en `PRO/dominio/` `estado-producto.ts` (`ACTIVO`, `DESACTIVADO`), `categoria-producto.ts` (constante con la lista predefinida y su validación), `precio.ts` (valor `Precio` en centavos enteros, desde y hacia cadena decimal, rango 0,01 a 999 999,99) y `errores.ts` (`ErrorDeDominio`, `DatosInvalidos` con los campos a corregir, `SesionInvalida`, `AccesoDenegado` con motivo)
- [X] T009 Implementar la entidad de dominio `Producto` (registrar, reconstruir, actualización parcial de información, categoría y precio, cambio de estado idempotente, cambio de publicación idempotente con la regla «publicado exige precio» y vista de gestión sin datos del responsable) en `PRO/dominio/producto.ts` (depende de T004, T008)
- [X] T010 [P] Crear los puertos `ProductoRepositorio` (`guardar`, `buscarPorId`, `actualizarCampos` que persiste solo las columnas modificadas, `fijarEstado` y `fijarPublicacion` que fijan el valor sin depender de una lectura previa y solo cambian la fecha de actualización si el valor cambia), `NegocioDelActor` (`obtenerNegocioId(usuarioId): Promise<string | null>`) y `Reloj` en `PRO/aplicacion/puertos/producto-repositorio.ts`, `PRO/aplicacion/puertos/negocio-del-actor.ts` y `PRO/aplicacion/puertos/reloj.ts`
- [X] T011 Crear en `PRO/aplicacion/acceso-producto.ts` los auxiliares compartidos por los casos de uso: completar el `Actor` con el `negocioId` obtenido del puerto `NegocioDelActor`, consultar `PoliticaAcceso` (importada de `USR/index.ts`) con el `negocioId` del producto como recurso (indefinido si no existe) y, si rechaza, registrar `ACCESO_RECHAZADO` con la operación y el motivo mediante `RegistroEventosSeguridad` (importado de `auditoria/index.ts`) y lanzar `SesionInvalida` (motivo `SIN_SESION`) o `AccesoDenegado` (FR-014, FR-016, A-9; depende de T006, T008, T010)
- [X] T012 Crear la migración `backend/migrations/1730000000005-CrearProductos.ts`: tabla `productos` con `negocio_id uuid NOT NULL` sin clave foránea e índice por `negocio_id`, `precio numeric(8,2) NULL` con `CHECK (precio > 0 AND precio <= 999999.99)`, restricción de valores de `estado`, `publicado boolean NOT NULL DEFAULT false`, `CHECK (publicado = false OR precio IS NOT NULL)`, `categoria` como texto sin restricción de valores y marcas de tiempo (data-model.md, research §4, §5 y §11)
- [X] T013 [P] Crear en `PRO/infraestructura/` la entidad TypeORM `producto.entidad.ts`, el repositorio `producto-repositorio.typeorm.ts` (la violación del `CHECK` de publicación se traduce a `DatosInvalidos` con el campo `precio`; `fijarEstado` y `fijarPublicacion` con `UPDATE ... WHERE id AND valor <> :nuevo`), el adaptador `negocio-del-actor.negocios.ts` que implementa el puerto con `ObtenerNegocioDelResponsable` importado de `NEG/index.ts`, y el reloj `reloj-sistema.ts` (depende de T007, T010, T012)
- [X] T014 [P] Crear el filtro de errores de dominio `PRO/presentacion/filtro-errores-producto.ts` que traduce `DatosInvalidos` → 400 (con los campos), `SesionInvalida` → 401 y `AccesoDenegado` → 403, sin datos internos y sin `404` (FR-015, A-9; depende de T008)
- [X] T015 Crear `PRO/productos.module.ts` (importa `UsuariosModule`, `NegociosModule` y `AuditoriaModule` solo por sus `index.ts`, registra la entidad, el repositorio, el adaptador y el reloj), `PRO/index.ts` exportando solo `ProductosModule`, y registrar el módulo en `backend/src/app.module.ts` importándolo solo por `PRO/index.ts` (depende de T013, T014)
- [X] T016 [P] Crear el soporte de pruebas: sustituir también el reloj de Productos en `backend/tests/integration/soporte/aplicacion.ts`; `backend/tests/integration/soporte/productos.ts` con `PRODUCTO_VALIDO` y auxiliares que crean un producto insertado directamente en la base para el negocio de un vendedor (con estado, precio y publicación configurables); `backend/tests/unit/productos/soporte/dobles.ts` con `ProductoRepositorioMemoria`, `NegocioDelActorFijo` y un repositorio de lectura desactualizada, reutilizando `AuditoriaEnMemoria`; y comprobar que `limpiarTablas` de `backend/tests/integration/soporte/base-datos.ts` vacía también `productos`
- [X] T017 Prueba de integración del repositorio en `backend/tests/integration/productos/repositorio.spec.ts`: guardar y recuperar por id, `actualizarCampos` modifica solo las columnas indicadas, `fijarEstado` y `fijarPublicacion` no cambian la fecha de actualización si el valor ya era el pedido, y las restricciones de la base rechazan un precio fuera de rango y un producto publicado sin precio (depende de T013, T015, T016)

**Checkpoint**: Base lista; las historias pueden comenzar

---

## Phase 3: User Story 1 - Registrar un producto (Priority: P1) 🎯 MVP — HU-09

**Goal**: Un Negocio/Vendedor con negocio registra un producto con su información descriptiva, categoría y precio opcional; queda asociado a su negocio, activo y no publicado, y el responsable puede consultarlo. Cubre HU-09 (RF-11, RF-15, RF-16, FR-001 a FR-007, FR-013, FR-015, FR-016, FR-018).

**Independent Test**: iniciar sesión como Negocio/Vendedor con negocio, registrar un producto y comprobar `201`, `ACTIVO`, `publicado` falso y el negocio asociado; consultarlo; probar con un vendedor sin negocio (403), con un Cliente (403) y con un identificador ajeno (escenarios 1 a 7 de quickstart.md).

### Tests for User Story 1 ⚠️

> Escribir primero; deben fallar antes de implementar

- [X] T018 [P] [US1] Pruebas unitarias de `RegistrarProducto` con puertos simulados en `backend/tests/unit/productos/aplicacion/registrar-producto.spec.ts`: crea el producto `ACTIVO`, no publicado, asociado al negocio del actor; con solo el nombre; con categoría de la lista y precio; datos inválidos, categoría fuera de la lista o precio inválido → `DatosInvalidos` sin crear; Cliente → `AccesoDenegado` con motivo `ROL` y evento `ACCESO_RECHAZADO`; vendedor sin negocio → `PERTENENCIA`; sin actor → `SesionInvalida` con motivo `SIN_SESION`; dos productos con el mismo nombre se crean (HU-09 CA-01 a CA-03)
- [X] T019 [P] [US1] Pruebas unitarias de `ConsultarProducto` en `backend/tests/unit/productos/aplicacion/consultar-producto.spec.ts`: el responsable consulta su producto, también desactivado y no publicado; producto de otro negocio, inexistente o con identificador de formato inválido → `AccesoDenegado` con motivo `PERTENENCIA` y evento; Cliente → `ROL`; sin actor → `SesionInvalida`; la vista nunca incluye al responsable (A-8, FR-013, FR-018)
- [X] T020 [P] [US1] Prueba de integración de `POST /productos` en `backend/tests/integration/productos/registro.e2e-spec.ts` (escenarios 1 a 6: éxito con la respuesta sin identificador del responsable, solo con nombre, `400` por nombre vacío, largos excedidos, categoría fuera de la lista, precios inválidos o campos no declarados como `negocioId`, `estado` o `publicado`, `401` sin sesión indicando que se requiere iniciar sesión, `403` para Cliente y para vendedor sin negocio indicando que no tiene permiso, dos productos con el mismo nombre)
- [X] T021 [P] [US1] Prueba de integración de `GET /productos/{id}` en `backend/tests/integration/productos/consulta.e2e-spec.ts` (escenarios 7, 15 y 28: `200` para el responsable incluso con producto desactivado y no publicado, `403` para producto del otro negocio, inexistente e identificador inválido —nunca `404—`, `403` para Cliente, `401` sin sesión, respuesta sin `responsableId`, correo ni rol)

### Implementation for User Story 1

- [X] T022 [P] [US1] Implementar el caso de uso `RegistrarProducto` (política con `REGISTRAR_PRODUCTO`, negocio tomado del actor, creación del `Producto`, guardado) en `PRO/aplicacion/registrar-producto.ts` (depende de T009, T011)
- [X] T023 [P] [US1] Implementar el caso de uso `ConsultarProducto` (búsqueda por id, política con `CONSULTAR_PRODUCTO` usando el negocio del producto como recurso, vista de gestión) en `PRO/aplicacion/consultar-producto.ts` (depende de T009, T011)
- [X] T024 [P] [US1] Crear el DTO de registro de producto con validación de forma, que rechaza con 400 los campos no declarados, en `PRO/presentacion/dto/registro-producto.dto.ts`
- [X] T025 [US1] Crear `PRO/presentacion/productos.controller.ts` con `POST /productos` y `GET /productos/:id` (`GuardiaAutenticacion` y `GuardiaRoles` con `@Roles(NEGOCIO_VENDEDOR)` como primera barrera, filtro de errores, `201` con la representación del producto) y registrar `RegistrarProducto`, `ConsultarProducto` y el controlador en `PRO/productos.module.ts` (depende de T015, T022, T023, T024)

**Checkpoint**: US1 completa y verificable por sí sola (MVP)

---

## Phase 4: User Story 2 - Actualizar un producto y su precio (Priority: P1) — HU-10

**Goal**: El responsable actualiza la información, la categoría y el precio de sus productos; nadie puede modificar un producto ajeno; actualizar no cambia la actividad ni la publicación. Cubre HU-10 (RF-12, RF-14, RF-15, FR-003 a FR-005, FR-008, FR-012, FR-014).

**Independent Test**: con dos vendedores con productos, A actualiza nombre, descripción, categoría y precio de un producto suyo (se ve en la consulta); lo mismo sobre un producto de B se rechaza con `403` y B no cambia (escenarios 8 a 16 de quickstart.md).

### Tests for User Story 2 ⚠️

- [X] T026 [P] [US2] Pruebas unitarias de `ActualizarProducto` en `backend/tests/unit/productos/aplicacion/actualizar-producto.spec.ts`: el responsable actualiza solo los campos enviados; dato, categoría o precio inválidos no cambian nada; categoría quitada con nulo; precio quitado si no está publicado y `DatosInvalidos` si está publicado; producto ajeno → `AccesoDenegado` con motivo `PERTENENCIA` y evento; inexistente → `PERTENENCIA`; Cliente → `ROL`; un producto desactivado o publicado se puede editar sin cambiar sus estados (HU-10 CA-01 a CA-03)
- [X] T027 [P] [US2] Prueba de integración de `PATCH /productos/{id}` en `backend/tests/integration/productos/actualizacion.e2e-spec.ts` con dos negocios reales (escenarios 8 a 16: `200` con cambio visible en la consulta, actualización parcial, `400` por datos, categoría o precio inválidos o campos no declarados y producto sin cambios, campo opcional vacío o `null` queda sin dato, `precio: null` rechazado con producto publicado, `403` al intentar con el producto del otro negocio y el otro intacto, `403` para identificador inexistente o inválido, `403` para Cliente, `401` sin sesión, edición con producto desactivado o publicado sin cambiar sus estados)
- [X] T028 [P] [US2] Prueba de concurrencia de la actualización del mismo producto en `backend/tests/concurrency/actualizacion-producto-concurrente.spec.ts`: dos `PATCH` simultáneos sobre campos distintos conservan ambos cambios; dos sobre el mismo campo terminan sin error y queda uno de los dos valores válidos; el producto nunca queda corrupto (caso límite de la spec, research §7, escenario 29)

### Implementation for User Story 2

- [X] T029 [P] [US2] Implementar el caso de uso `ActualizarProducto` (política con `ACTUALIZAR_PRODUCTO`, actualización parcial y persistencia de las columnas modificadas, respuesta con el producto releído) en `PRO/aplicacion/actualizar-producto.ts` (depende de T009, T011)
- [X] T030 [P] [US2] Crear el DTO `PRO/presentacion/dto/actualizar-producto.dto.ts` (`nombre`, `descripcion`, `categoria`, `precio` como cadena o nulo), que rechaza con 400 los campos no declarados
- [X] T031 [US2] Añadir `PATCH /productos/:id` (con `GuardiaAutenticacion`, `GuardiaRoles` y `@Roles(NEGOCIO_VENDEDOR)`) a `PRO/presentacion/productos.controller.ts` y registrar `ActualizarProducto` en `PRO/productos.module.ts` (depende de T025, T029, T030)

**Checkpoint**: US1 y US2 funcionan; el producto se puede registrar, consultar y actualizar de punta a punta

---

## Phase 5: User Story 3 - Activar o desactivar un producto (Priority: P2) — HU-11

**Goal**: El responsable activa o desactiva su producto; el estado es consultable y no altera la publicación ni la información; nadie cambia el estado de un producto ajeno. Cubre HU-11 (RF-13, FR-006, FR-009, FR-011, FR-012, FR-014).

**Independent Test**: desactivar y reactivar un producto propio y verificar el estado en la consulta; pedir el estado actual no falla; el responsable de otro negocio no puede cambiarlo (escenarios 17 a 19, 23 y 30 de quickstart.md).

### Tests for User Story 3 ⚠️

- [X] T032 [P] [US3] Pruebas unitarias de `CambiarEstadoProducto` en `backend/tests/unit/productos/aplicacion/cambiar-estado-producto.spec.ts`: activar y desactivar el producto propio; pedir el estado actual no cambia nada ni falla; producto ajeno → `PERTENENCIA` con evento y estado intacto; Cliente → `ROL`; sin actor → `SIN_SESION`; inexistente → `AccesoDenegado`; valor inválido → `DatosInvalidos`; con un repositorio de lectura desactualizada se persiste el estado pedido y la respuesta coincide con lo persistido; la publicación no cambia (HU-11 CA-01, CA-02)
- [X] T033 [P] [US3] Prueba de integración de `PUT /productos/{id}/estado` en `backend/tests/integration/productos/estado.e2e-spec.ts` (escenarios 17 a 19 y 23: desactivar y reactivar con el estado visible en `GET`, estado repetido `200` sin cambiar `actualizadoEn`, `400` por valor inválido, `403` al cambiar el estado del producto de otro negocio y el otro intacto, `403` para identificador inexistente, `403` para Cliente, `401` sin sesión, producto publicado que sigue publicado al activarlo o desactivarlo)
- [X] T034 [P] [US3] Prueba de concurrencia en `backend/tests/concurrency/estado-producto-concurrente.spec.ts`: solicitudes simultáneas `ACTIVO` y `DESACTIVADO` sobre el mismo producto terminan sin error, dejan un estado válido y cuyas respuestas son coherentes con él; repetir el mismo estado no cambia la fecha de actualización (escenario 30, research §3)

### Implementation for User Story 3

- [X] T035 [US3] Implementar el caso de uso `CambiarEstadoProducto` (política con `CAMBIAR_ESTADO_PRODUCTO`, validar el valor, persistir siempre el estado pedido con `fijarEstado` sin depender de la lectura previa y responder con el producto releído) en `PRO/aplicacion/cambiar-estado-producto.ts` (depende de T009, T011)
- [X] T036 [P] [US3] Crear el DTO `PRO/presentacion/dto/estado-producto.dto.ts` con el valor de estado y validación de forma
- [X] T037 [US3] Añadir `PUT /productos/:id/estado` (con `GuardiaAutenticacion`, `GuardiaRoles` y `@Roles(NEGOCIO_VENDEDOR)`) a `PRO/presentacion/productos.controller.ts` y registrar `CambiarEstadoProducto` en `PRO/productos.module.ts` (depende de T031, T035, T036)

**Checkpoint**: US1 a US3 funcionan de forma independiente

---

## Phase 6: User Story 4 - Publicar y despublicar un producto (Priority: P2) — HU-12

**Goal**: El responsable publica su producto en el catálogo de su negocio (solo con precio) y lo despublica; la publicación es independiente de la actividad; nadie publica un producto ajeno. Cubre HU-12 (RF-17, FR-007, FR-010 a FR-012, FR-014).

**Independent Test**: publicar un producto con precio y comprobar `publicado` verdadero; despublicarlo; un producto sin precio no se publica; un producto desactivado se puede publicar; el responsable de otro negocio no puede publicar (escenarios 20 a 24 y 31 de quickstart.md).

### Tests for User Story 4 ⚠️

- [X] T038 [P] [US4] Pruebas unitarias de `CambiarPublicacionProducto` en `backend/tests/unit/productos/aplicacion/cambiar-publicacion-producto.spec.ts`: publicar con precio; publicar sin precio → `DatosInvalidos` con el campo `precio` y sigue no publicado; despublicar; pedir la publicación actual no cambia nada ni falla; publicar un producto desactivado; producto ajeno → `PERTENENCIA` con evento; Cliente → `ROL`; sin actor → `SIN_SESION`; inexistente → `AccesoDenegado`; valor no booleano → `DatosInvalidos`; con lectura desactualizada se persiste la publicación pedida; la actividad no cambia (HU-12 CA-01, CA-02)
- [X] T039 [P] [US4] Prueba de integración de `PUT /productos/{id}/publicacion` en `backend/tests/integration/productos/publicacion.e2e-spec.ts` (escenarios 20 a 24: publicar con precio `200`, publicar sin precio `400` indicando que falta el precio, despublicar, repetir publicar y despublicar `200` sin cambios, producto desactivado publicable y publicado a la vez, `400` por `publicado` ausente o no booleano, `403` para el producto del otro negocio y el otro intacto, `403` para identificador inexistente, `403` para Cliente, `401` sin sesión)
- [X] T040 [P] [US4] Prueba de concurrencia en `backend/tests/concurrency/publicar-frente-a-precio.spec.ts`: solicitudes simultáneas de publicar y de quitar el precio sobre el mismo producto nunca dejan un producto publicado sin precio (restricción de la base, research §4); publicaciones y despublicaciones simultáneas terminan sin error con un estado válido (escenario 31)

### Implementation for User Story 4

- [X] T041 [US4] Implementar el caso de uso `CambiarPublicacionProducto` (política con `CAMBIAR_PUBLICACION_PRODUCTO`, validar la regla «publicado exige precio» en el dominio, persistir con `fijarPublicacion` sin depender de la lectura previa, traducir la violación de la restricción de la base a `DatosInvalidos` y responder con el producto releído) en `PRO/aplicacion/cambiar-publicacion-producto.ts` (depende de T009, T011)
- [X] T042 [P] [US4] Crear el DTO `PRO/presentacion/dto/publicacion-producto.dto.ts` con el valor booleano `publicado` y validación de forma
- [X] T043 [US4] Añadir `PUT /productos/:id/publicacion` (con `GuardiaAutenticacion`, `GuardiaRoles` y `@Roles(NEGOCIO_VENDEDOR)`) a `PRO/presentacion/productos.controller.ts` y registrar `CambiarPublicacionProducto` en `PRO/productos.module.ts` (depende de T037, T041, T042)

**Checkpoint**: Las cuatro historias funcionan de forma independiente

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificaciones transversales y documentación (Principios VIII y X)

- [X] T044 [P] Prueba de integración de eventos de seguridad en `backend/tests/integration/productos/eventos-seguridad.e2e-spec.ts` (escenario 27: existen `ACCESO_RECHAZADO` con usuario cuando existe, operación, motivo y fecha y hora para sin sesión, rol y pertenencia en registrar, consultar, actualizar, cambiar estado y cambiar publicación; ninguno contiene datos del responsable más allá de su identificador) (FR-016)
- [X] T045 [P] Pruebas de integración de cambio de rol y de negocio desactivado en `backend/tests/integration/productos/cambio-rol-y-negocio-desactivado.e2e-spec.ts` (escenarios 25 y 26: un responsable cuyo negocio está desactivado gestiona sus productos con normalidad; un Administrador cambia el rol de un responsable, su siguiente intento de gestionar productos es `403` y los productos conservan datos, estados y asociación) (A-6, FR-017)
- [X] T046 [P] Verificar que `requisitos/03-requisitos-funcionales.md` (RF-11 a RF-17) y `analisis-del-sistema/01-historias-de-usuario.md` (HU-09 a HU-12) siguen coincidiendo con lo implementado y probado: producto nuevo activo y no publicado, precio opcional al registrar y obligatorio para publicar, categoría de una lista predefinida, actividad y publicación independientes, despublicar; añadir un bloque de reglas de la gestión de productos como el de la gestión de negocios, y corregir o registrar lo pendiente si difiere (Principio X)
- [X] T047 [P] Verificar que `docs/SDD/SDD.md` (§10.3), `arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md`, `specs/001-usuarios-autenticacion-roles/spec.md` y `specs/002-gestion-negocios/` (research §2, contrato `negocios-api.md`) siguen coherentes con la política ampliada y con el nuevo contrato público `ObtenerNegocioDelResponsable`; añadir a las reglas complementarias de ADR-006 las operaciones de producto y corregir lo que difiera (Principio X)
- [X] T048 Auditoría de seguridad: verificar que ninguna respuesta, evento ni registro técnico del módulo incluya el identificador del usuario responsable (salvo el usuario responsable de un evento), credenciales ni datos de su cuenta, que un `403` sobre un producto inexistente o con identificador inválido es indistinguible de uno ajeno y que `negocioId` nunca se acepta como entrada (FR-002, FR-018, research §8)
- [X] T049 Ejecutar la comprobación de dependencias entre capas y entre módulos (reglas de T001) sobre todo `backend/src/` y corregir cualquier violación (Principios III y IV)
- [X] T050 Ejecutar la suite completa de `backend/` (unitarias, integración y concurrencia de las funcionalidades 001, 002 y 003), el lint, el formato y la compilación, y corregir cualquier regresión de 001 o 002 causada por la ampliación de la política o por el nuevo contrato de Negocios
- [ ] T051 [validado en parte el 2026-11-05: instalación, migraciones, Administrador, compilación y arranque, `GET /salud`, pruebas unitarias/integración/concurrencia, cobertura, lint, OpenAPI, Postman y jscpd se ejecutaron siguiendo la guía; los 31 escenarios y SC-002 a SC-007 tienen evidencia automática (ver quickstart, tras la tabla de escenarios); **queda solo la medición manual de SC-001** (tiempo de una persona; no se sustituye por la latencia de k6); k6 y ZAP se ejecutaron el 2026-11-18] Ejecutar la validación de `quickstart.md` completa (31 escenarios), comprobar SC-001 a SC-007 (SC-001 en cuanto a tiempo, de forma manual con el servicio en marcha) y completar en él los comandos concretos que falten

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup; bloquea todas las historias.
- **User Stories (Phase 3 a 6)**: dependen de Foundational.
- **Polish (Phase 7)**: depende de las historias deseadas.

### User Story Dependencies

- **US1 (P1)**: empieza tras Foundational; no depende de otras historias. Crea el controlador `productos.controller.ts` e incluye la consulta del propio producto.
- **US2 (P1)**: empieza tras Foundational. Sus pruebas de integración usan los auxiliares de T016 (producto insertado en la base), pero conviene terminar US1 primero por el controlador compartido.
- **US3 (P2)** y **US4 (P2)**: sus casos de uso, DTO y pruebas no comparten archivos entre sí ni con US2, pero el controlador y el módulo se editan en orden (T025 → T031 → T037 → T043).

### Within Each User Story

- Las pruebas se escriben primero y deben fallar.
- Dominio → puertos → repositorio → casos de uso → controlador → cableado.
- Historia completa antes de pasar a la siguiente prioridad.

### Parallel Opportunities

- En Setup: T002.
- En Foundational: T003, T004 y T005 (pruebas); T008, T010, T013, T014, T016.
- En US1: T018 a T021 (pruebas); T022, T023 y T024.
- En US2: T026, T027 y T028; T029 y T030.
- En US3: T032, T033 y T034; T036.
- En US4: T038, T039 y T040; T042.
- En Polish: T044 a T047.

---

## Parallel Example: User Story 2

```text
# Pruebas de US2 en paralelo (archivos distintos):
T026 actualizar-producto.spec.ts · T027 actualizacion.e2e-spec.ts · T028 actualizacion-producto-concurrente.spec.ts

# Caso de uso y DTO de US2 en paralelo:
T029 actualizar-producto.ts · T030 actualizar-producto.dto.ts
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Completar Phase 1 (Setup) y Phase 2 (Foundational).
2. Completar Phase 3 (US1).
3. **Detenerse y validar**: escenarios 1 a 7 de quickstart.md.

### Incremental Delivery

1. Setup + Foundational → política ampliada, contrato de Negocios, dominio y persistencia listos.
2. US1 → registro y consulta del producto propio (MVP).
3. US2 → actualización, categoría y precio con aislamiento entre negocios.
4. US3 → activar y desactivar.
5. US4 → publicar y despublicar con la regla de precio.
6. Polish → eventos, documentación y validación completa.

### Notas

- Cada tarea referencia su HU/RF/FR; cada commit de implementación debe citar al menos uno (Principio II).
- No implementar nada fuera del alcance de spec.md: consulta por Clientes, búsqueda, listados, stock, carrito, administración de productos y de categorías, imágenes, baja de productos, endpoint o tabla de categorías.
- Las tareas de pruebas de las funcionalidades ya implementadas (001 y 002) no se repiten; T003 y T050 protegen que sigan pasando.


---

## Phase 8: Quality Attribute Validation & Evidence

**Purpose**: Hacer **medibles y demostrables** los atributos QA-01 a QA-06 del módulo Productos (sección *Quality Attributes* de [spec.md](spec.md)): matriz con umbral definido y resultado real, herramientas de prueba/validación/medición, evidencias en `reports/quality/` y trazabilidad completa (RF → HU → QA → DA → ADR → táctica → código → prueba → métrica → evidencia). Las tareas de **ejecución** de herramientas externas quedan abiertas hasta que se ejecuten; **nunca** se escriben resultados a mano (Principio VIII). Rutas relativas a la raíz del repositorio.

**Prerequisites**: Fases 1 a 7 completas (módulo Productos implementado y probado).

### Documentación y matriz de atributos

- [X] T052 Crear `docs/calidad/atributos-de-calidad.md` con la distinción prueba/validación/medición, el origen de cada atributo (declarando las brechas de `requisitos/04`), la matriz `ID | Atributo | Escenario | Métrica | Umbral | Herramienta | Evidencia` y el registro de resultados separado de los umbrales (QA-01 a QA-06)
- [X] T053 [P] Añadir la sección *Quality Attributes* con la estructura completa (ID, atributo, importancia, escenario, estímulo, condición, respuesta, métrica, umbral, herramienta, evidencia, requisito, decisión/táctica) a `specs/003-gestion-productos/spec.md`, la tabla QA → táctica → componente → prueba a `plan.md` y las decisiones de herramientas, umbrales y el hallazgo de complejidad a `research.md` (§13 a §15)
- [X] T054 [P] Crear `docs/calidad/herramientas-y-medicion.md` separando herramientas de desarrollo, prueba, validación y medición, con su estado real, la decisión de no incorporar SonarQube/SonarCloud y lo que se evitó a propósito (microservicios, Kubernetes, caché, etc.)
- [X] T055 [P] Crear `docs/calidad/trazabilidad.md` con la cadena RF → HU → QA → DA → ADR → táctica → componente → código → prueba → métrica → evidencia para RF-11 a RF-17, RF-05 y, a nivel de módulo, RF-01 a RF-10, y la lista de elementos sin relación clara

### Interoperabilidad y disponibilidad (QA-05, QA-06)

- [X] T056 [P] Crear el contrato `docs/api/openapi.yaml` (OpenAPI 3) de los módulos implementados (salud, usuarios, negocios, productos) con esquemas, códigos de respuesta y errores
- [X] T057 Prueba de conformidad `backend/tests/integration/interoperabilidad/openapi-contrato.e2e-spec.ts` (Jest + Ajv + yaml): cada operación documentada existe en la API real y viceversa, con el mismo código de éxito, y las respuestas reales (éxito, 400, 401, 403, 404) cumplen los esquemas; añadir `yaml` y `ajv` como dependencias de desarrollo (depende de T056)
- [X] T058 [P] Añadir `GET /salud` en `backend/src/compartido/salud.controller.ts` (público, sin datos internos; 503 si la base no responde), registrarlo en `backend/src/app.module.ts` y probarlo en `backend/tests/unit/compartido/salud.controller.spec.ts` y `backend/tests/integration/compartido/salud.e2e-spec.ts`
- [X] T059 [P] Crear la colección Postman `docs/api/postman/marketplace-productos.postman_collection.json` y el entorno `local.postman_environment.json` (5 operaciones, errores 400, aislamiento entre negocios, 401)

### Testabilidad y mantenibilidad (QA-04, QA-03)

- [X] T060 [P] Configurar la cobertura de Jest (`collectCoverageFrom`, reporteros) en `backend/jest.config.ts` y los scripts `test:coverage`, `calidad:cobertura`, `calidad:lint`, `calidad:complejidad`, `calidad:duplicacion`, `calidad:interoperabilidad` y `calidad:resumen` en `backend/package.json`
- [X] T061 Crear `backend/scripts/calidad/resumen-cobertura.mjs` (cobertura por módulo y capa) y ejecutar `npm run test:coverage` con `--json --outputFile=../reports/quality/summary/jest-resultados.json` guardando la evidencia real en `reports/quality/coverage/` y `reports/quality/summary/`
- [X] T062 [P] Ejecutar `npm run calidad:lint` y `npm run calidad:complejidad` y guardar `eslint.json` y `complejidad.json` en `reports/quality/maintainability/`; registrar el hallazgo de complejidad de `PoliticaAcceso.permitir` (research §15)
- [X] T063 [P] Ejecutar `npm run calidad:duplicacion` (jscpd, descarga externa con `npx`) y guardar `jscpd-report.json` en `reports/quality/maintainability/` (QA-03.4) — **ejecutado el 2026-11-05: 2,11 % de líneas duplicadas (92 de 4350, 5 clones) → PASS (umbral ≤ 3 %)**
- [X] T064 [P] Crear `backend/tests/unit/documentacion/diagramas.spec.ts` que compara los diagramas con el código (módulos implementados frente a `src/modules/`, componentes de Productos, rutas frente a OpenAPI, bloques cerrados)

### Rendimiento y disponibilidad (QA-01, QA-06)

- [X] T065 [P] Crear `backend/tests/performance/productos.js` (k6) con preparación de vendedores y negocios, el flujo de las 5 operaciones reales de Productos, etiquetas por operación y umbrales (p50, p95, p99, throughput, tasa de error, VU)
- [X] T066 Ejecutar k6 (`k6 run --summary-export=../reports/quality/performance/productos-resumen.json …`) con el backend, la base y el Administrador listos, y guardar `productos-resumen.json` (QA-01.1 a QA-01.5, QA-06.2) (depende de T065) — **ejecutado el 2026-11-18** con la imagen Docker `grafana/k6:latest` (k6 v2.3.0): 5 VU, 45 s, 822 solicitudes; p50 14,21 ms, p95 168,57 ms, p99 464,36 ms, 17,23 req/s, 0 % de error, 100 % de solicitudes exitosas → **PASS** en los seis (umbrales sin modificar)

### Seguridad e interoperabilidad externas (QA-02, QA-05)

- [X] T067 [P] Ejecutar la colección Postman con `newman` y guardar `reports/quality/interoperability/newman-resultados.json` (QA-05.2) — **ejecutado el 2026-11-05 con `npm run calidad:postman`: 41 solicitudes, 84 aserciones, 0 fallos → PASS; la evidencia se guarda saneada (sin contraseñas ni cookies)**
- [x] T068 [P] Ejecutar OWASP ZAP (`zap-api-scan.py` sobre `docs/api/openapi.yaml`, procedimiento del quickstart §14) y guardar `reports/quality/security/zap-reporte.json` (QA-02.2); revisar y corregir cualquier alerta de riesgo Alto — **EJECUTADA el 2026-11-18**: ZAP 2.17.0 (imagen Docker oficial `ghcr.io/zaproxy/zaproxy:stable`), análisis básico sin sesión; 0 alertas de riesgo Alto, 0 Medio, 0 Bajo y 3 informativas; evidencia en `reports/quality/security/zap-reporte.json`. No hizo falta corregir código.

### Evidencias, diagramas y consolidación

- [X] T069 [P] Crear la estructura `reports/quality/{summary,coverage,maintainability,performance,security,interoperability}/` con `README.md` explicando cada carpeta y la semántica de `PENDIENTE`
- [X] T070 Crear `backend/scripts/calidad/consolidar-calidad.mjs` que lee las evidencias reales, las compara con los umbrales y escribe `reports/quality/summary/resumen-calidad.md` y `.json` (PASS / FAIL / PENDIENTE, sin inventar valores) (depende de T061, T062)
- [X] T071 [P] Rehacer los diagramas en `arquitectura/diagramas/`: contexto C4, contenedores C4, componentes de Productos, Clean Architecture, secuencia de registro de producto, flujo de seguridad y flujo de pruebas y calidad, con nomenclatura única, `PLANIFICADO` frente a implementado y un `README.md` (leyenda, glosario, estado de los ADR); marcar los diagramas de Pedidos, Inventario y Delivery como PLANIFICADO
- [X] T072 [P] Corregir los bloques de código sin cerrar en `docs/SDD/SDD.md`, `requisitos/02`, `04`, `05`, `docs/propuesta/01`, `arquitectura/enfoque/` y `arquitectura/estilo-arquitectonico.md`, y actualizar la coherencia de ADR-006 (regla de Productos), ADR-009 (pruebas y medición), SDD §10.3, `requisitos/03` y los contratos de 002
- [X] T073 Reescribir `quickstart.md` como guía reproducible (instalación, variables, base de datos, migraciones, ejecución, pruebas, cobertura, lint, OpenAPI/Postman, k6, seguridad, evidencias) usando solo scripts existentes de `package.json`
- [x] T074 Tras ejecutar T063, T066, T067 y T068, volver a ejecutar `npm run test:coverage` y `npm run calidad:resumen`, actualizar el registro de resultados de `docs/calidad/atributos-de-calidad.md` §4 y la sección *Quality Attributes* de `spec.md` con los valores reales (sin redondear a favor) (depende de T063, T066, T067, T068) — **CERRADA (2026-11-19)**: consolidado con T063 y T067 (2026-11-05), T066 y T068 (2026-11-18): 19 PASS, 0 FAIL, 0 PENDIENTE entre las mediciones con QA definido (`npm run calidad:resumen` repetido). **No se repitió `npm run test:coverage`**: ningún archivo de `backend/src`, `backend/tests` ni `backend/migrations` es posterior a `jest-resultados.json` (2026-11-05), por lo que la evidencia de Jest y de cobertura sigue vigente. Los valores de k6 y ZAP coinciden con `productos-resumen.json` y `zap-reporte.json`.
- [ ] T075 Validación final de atributos: cada QA-01 a QA-06 en `PASS`, o un `FAIL` explicado con acción correctiva o decisión documentada; confirmar T051 (validación completa del quickstart y SC-001 medido de forma manual) (depende de T074) — **PENDIENTE**: los 19 QA con escenario definido están en PASS (incluido QA-02.2) y ninguno en FAIL, pero T075 exige confirmar T051 y **SC-001 no se ha medido** (requiere una persona). No equivale a que todos los atributos del sistema estén validados: AC-02, AC-05, AC-07, AC-08 y RNF-09 no tienen escenario medible.

### Cierre de la fase (2026-11-05)

- [X] T076 [P] Añadir a `backend/tests/unit/documentacion/diagramas.spec.ts` la validación estructural de la sintaxis Mermaid de los 10 diagramas (bloques balanceados, clases definidas, nodos y participantes declarados); no es un renderizador, que no está disponible en el entorno
- [X] T077 [P] Crear `backend/scripts/calidad/ejecutar-postman.mjs` y el script `npm run calidad:postman`: ejecuta newman y guarda una evidencia saneada (el informe bruto contiene contraseñas y cookies y se borra del directorio temporal)
