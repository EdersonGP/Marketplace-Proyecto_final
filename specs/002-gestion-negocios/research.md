# Research: Gestión de negocios

**Date**: 2026-11-02 · **Plan**: [plan.md](plan.md)

No se evaluó ninguna tecnología nueva: se conservan las decisiones de
[ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md). Este documento
fija las decisiones de diseño que la especificación delegó al plan. Las tres decisiones de
alcance se tomaron con el usuario el 2026-11-02 (ver *Clarifications* en la spec); el resto son
valores por defecto razonables que se pueden cambiar sin alterar ADR-006.

## 1. Dónde vive la asociación usuario–negocio

- **Decisión**: la tabla `negocios` guarda el identificador del usuario responsable. El módulo
  Negocios es el único dueño de esa relación; el módulo Usuarios no conoce los negocios.
- **Justificación**: Principio III (un módulo no accede a los datos internos de otro) y
  coherencia con SDD §10.2 (Negocios es el dueño de la relación usuario–negocio).
  Evita que la sesión o el usuario carguen un dato de otro módulo.
- **Alternativas**: columna `negocio_id` en `usuarios` (acopla Usuarios a Negocios); copiar el
  negocio a la sesión (obligaría a revalidar al cambiar el negocio y rompe "el rol y los datos
  se leen en cada solicitud").

## 2. Cómo se obtiene el `negocioId` del actor

- **Decisión**: cada caso de uso de Negocios resuelve el negocio del actor consultando su propio
  repositorio por responsable, y consulta la política con un `Actor` que ya incluye ese
  `negocioId` (el campo ya existe en el `Actor` de la funcionalidad 001 para este fin, FR-010).
- **Justificación**: no modifica `ValidarSesion` ni `Actor`; el dato se lee fresco en cada
  solicitud, igual que el rol. Con un solo negocio por usuario basta una búsqueda por responsable
  (índice único).
- **Alternativas**: que Usuarios invoque a Negocios al validar la sesión (dependencia circular
  entre módulos).
- **Diferido → resuelto en la funcionalidad 003**: exponer el negocio del actor a otros módulos se decidió
  cuando Productos lo necesitó (Principio IX): `negocios/index.ts` exporta además el caso de uso de solo
  lectura `ObtenerNegocioDelResponsable` (`specs/003-gestion-productos/research.md` §1). Inventario y Pedidos
  lo reutilizarán cuando se implementen.

## 3. Ampliación de la política de acceso

- **Decisión**: se añaden a `Operacion` (módulo Usuarios) `REGISTRAR_NEGOCIO`,
  `ACTUALIZAR_NEGOCIO`, `CAMBIAR_ESTADO_NEGOCIO` y `CONSULTAR_NEGOCIO`, con estas reglas:

  | Operación | Condición |
  |-----------|-----------|
  | `REGISTRAR_NEGOCIO` | Rol `NEGOCIO_VENDEDOR` (otro rol → motivo `ROL`) |
  | `ACTUALIZAR_NEGOCIO`, `CAMBIAR_ESTADO_NEGOCIO` | Rol `NEGOCIO_VENDEDOR` (si no, `ROL`) y `recurso.negocioId` igual al `negocioId` del actor (si no, `PERTENENCIA`) |
  | `CONSULTAR_NEGOCIO` | Cualquier actor autenticado, sobre cualquier negocio |

  Sin actor, todas rechazan con `SIN_SESION`. La regla de pertenencia genérica que ya existía (un
  Negocio/Vendedor del negocio X sobre un recurso del negocio Y → `PERTENENCIA`) se mantiene y se
  comprueba antes en todas las operaciones **excepto `CONSULTAR_NEGOCIO`**: la información pública
  de un negocio es legible por cualquier usuario autenticado, incluido un Negocio/Vendedor respecto
  del negocio de otro, porque la consulta es de solo lectura y no concede ninguna modificación
  (FR-010). La excepción vive en la política, no en el caso de uso.
- **Justificación**: ADR-006 pide una política reutilizable que todo caso de uso no público
  consulte, y la spec (FR-013) exige usarla. Los cambios son aditivos y no alteran las operaciones
  de la funcionalidad 001, cuyas pruebas siguen aplicando.
- **Alternativas**: que Negocios tenga su propia política (duplica la regla de pertenencia y
  contradice FR-010 de 001); hacer la política genérica por tabla de permisos (complejidad no
  justificada con un solo módulo nuevo).
- **Cambio de contrato público de Usuarios**: `usuarios/index.ts` pasa a exportar además
  `MotivoRechazo` y `TipoEventoSeguridad` para que Negocios emita `ACCESO_RECHAZADO` con el
  mismo vocabulario sin importar archivos internos.

## 4. Un negocio por usuario

- **Decisión**: restricción de unicidad en la columna del responsable. El caso de uso comprueba
  antes si ya existe un negocio (mensaje claro) y la base resuelve el registro concurrente: de dos
  solicitudes simultáneas del mismo usuario solo una se crea.
- **Justificación**: mismo patrón que la unicidad del correo en la funcionalidad 001 (FR-002).
- **Alternativa**: verificar solo en la aplicación (no es seguro ante concurrencia).

## 5. Formato de los datos del negocio

- **Decisión**: límites por defecto — nombre 1 a 120 caracteres (obligatorio); descripción hasta
  1000; categoría hasta 80; horario de atención hasta 200; información de contacto hasta 200;
  ubicación (dirección en texto) hasta 300. Todos son texto libre y se recortan los espacios
  sobrantes; un texto opcional vacío equivale a "sin dato". El nombre no es único.
- **Justificación**: RF-06 a RF-10 listan los campos sin estructura; la documentación no define
  catálogo de categorías ni formato de horario, y la clarificación fijó la ubicación como
  dirección en texto. Es lo mínimo que satisface la spec sin inventar funcionalidad.
- **Alternativas**: catálogo de categorías (un RF que no existe); coordenadas (descartado en la
  clarificación).

## 6. Estado del negocio

- **Decisión**: valores `ACTIVO` y `DESACTIVADO`; el negocio nace `ACTIVO`. El cambio se hace con
  una operación que fija el estado deseado (idempotente), no con una operación "alternar".
- **Justificación**: pedir el estado que ya tiene no debe fallar ni cambiar nada (FR-008); fijar
  el estado evita resultados distintos ante solicitudes repetidas o simultáneas.
- **Alternativas**: operaciones separadas `activar`/`desactivar`; alternar (no idempotente).

## 7. Actualización parcial y concurrencia de ediciones

- **Decisión**: la actualización de información modifica solo los campos enviados y persiste solo
  esas columnas; la ubicación y el estado se guardan en operaciones propias. Dos ediciones
  simultáneas de campos distintos no se pisan; sobre el mismo campo prevalece la última guardada.
- **Justificación**: la spec solo exige que el negocio no quede corrupto (caso límite); no se
  introduce control de versiones porque ningún RF lo pide (Principio IX).
- **Alternativas**: bloqueo optimista con número de versión (complejidad sin requisito).

## 8. Modelo de rutas y respuesta de errores

- **Decisión**: rutas por identificador de negocio (`/negocios/{id}`). La política decide antes de
  consultar el recurso, de modo que un responsable que intenta gestionar un negocio que no es el
  suyo recibe `403` tanto si existe como si no (no se filtra su existencia). La consulta pública
  de un identificador inexistente o con formato inválido responde `404`.
- **Justificación**: HU-06 CA-03 exige poder intentar y rechazar la modificación de "otro negocio";
  el identificador explícito hace verificable la regla. No se crea una ruta `/negocios/yo`
  porque ningún RF la pide (Principio IX).
- **Alternativas**: rutas "del propio negocio" sin identificador (la regla de pertenencia
  quedaría sin superficie que probar).

## 9. Eventos de seguridad

- **Decisión**: se reutiliza el puerto `RegistroEventosSeguridad` del módulo Auditoría con el tipo
  `ACCESO_RECHAZADO`, la operación y el motivo (`SIN_SESION`, `ROL`, `PERTENENCIA`). La guardia de
  autenticación de Usuarios sigue emitiendo `SIN_SESION` en las rutas protegidas.
- **Justificación**: FR-015 pide solo los rechazos; los cambios de negocio no son operaciones sobre
  pedidos, pagos, inventario o entregas (RF-97) y no se registran para no ampliar el alcance.
- **Alternativas**: auditar también altas y cambios de estado (podría hacerse al ampliar la
  auditoría con RF-101).

## 10. Persistencia sin clave foránea entre módulos

- **Decisión**: `negocios.responsable_id` es un `uuid` sin clave foránea hacia `usuarios`.
- **Justificación**: Principio III; el dato de usuario viene de una sesión validada, y la baja de
  usuarios queda fuera de alcance. La integridad se garantiza por el flujo (solo un actor
  autenticado registra su propio negocio).
- **Alternativas**: clave foránea hacia `usuarios` (acopla los esquemas de dos módulos).
