# Quickstart de validación: Gestión de negocios

**Spec**: [spec.md](spec.md) · **Contrato**: [contracts/negocios-api.md](contracts/negocios-api.md) · **Modelo**: [data-model.md](data-model.md)

Guía para comprobar de punta a punta que la funcionalidad cumple la especificación. Los comandos
son los de [001 · quickstart](../001-usuarios-autenticacion-roles/quickstart.md) y se ejecutan
desde `backend/`.

## Prerrequisitos

- Todo lo de la funcionalidad 001 funcionando (migraciones, PostgreSQL, primer Administrador).
- Un usuario con rol Negocio/Vendedor: se registra por la API pública (nace Cliente) y el
  Administrador le asigna el rol con `PUT /usuarios/{id}/rol`. Se necesitan al menos **dos** de estos
  usuarios (para las pruebas de aislamiento) y un Cliente.

- **Codificación de la base de datos**: las bases deben crearse en `UTF8` para guardar cualquier texto Unicode (nombres con tildes, ñ, caracteres de otros idiomas). `npm run bd:local` lo hace en clústeres nuevos y las pruebas recrean la base de pruebas si no está en UTF-8; una base de desarrollo en otra codificación (por ejemplo `WIN1252`) debe recrearse con `CREATE DATABASE ... ENCODING 'UTF8' TEMPLATE template0`.

## Preparación

1. Aplicar las migraciones nuevas: `npm run migration:run`.
2. Iniciar el servicio: `npm run start:dev`.

## Pruebas automáticas

| Comando | Qué ejecuta |
|---------|-------------|
| `npm run test:unit` | Reglas del dominio del negocio, política de acceso ampliada y casos de uso con puertos simulados. |
| `npm run test:integration` | La API de Negocios contra PostgreSQL de pruebas, con dos negocios reales. |
| `npm run test:concurrency` | Dos registros simultáneos del mismo usuario: se crea exactamente un negocio (FR-004); dos actualizaciones simultáneas del mismo negocio no lo dejan corrupto. |
| `npm run lint` | Reglas de capas y de módulos, ahora con el módulo `negocios`. |

Resultado esperado: todas pasan, incluidas las de la funcionalidad 001 sin cambios, y cada prueba
indica el HU/RF que cubre (Principio VIII).

## Escenarios de validación (un escenario por criterio de aceptación)

| # | Escenario | Resultado esperado | Cubre |
|---|-----------|--------------------|-------|
| 1 | Negocio/Vendedor registra su negocio con datos válidos | `201`, estado `ACTIVO`, asociado a su usuario | HU-05, FR-001, FR-003, FR-005 |
| 2 | Registrar sin nombre, con campos demasiado largos o con campos no declarados (`estado`, `responsableId`) | `400` indicando qué corregir; no se crea el negocio | FR-002 |
| 3 | Registrar con un rol distinto de Negocio/Vendedor o sin sesión | `403` / `401` | FR-014, RF-05 |
| 4 | Un Negocio/Vendedor con negocio intenta registrar otro | `409`; el primero no cambia | FR-004 |
| 5 | Dos registros simultáneos del mismo usuario | Exactamente un negocio creado | FR-004 |
| 6 | Un Cliente, y también un Negocio/Vendedor con su propio negocio, consultan un negocio con y sin ubicación | `200` para ambos; con ubicación aparece, sin ella `ubicacion` es `null`; el vendedor no puede modificar el negocio ajeno | HU-08, FR-010 |
| 7 | La consulta pública no incluye datos del responsable | Sin `responsableId`, correo ni rol | FR-011 |
| 8 | Consultar un negocio inexistente o con identificador inválido | `404` | HU-08 |
| 9 | Consultar sin sesión | `401` | RNF-10 |
| 10 | El responsable actualiza su información | `200`; una consulta posterior muestra los valores nuevos | HU-06 CA-01, FR-006 |
| 11 | Actualización parcial: enviar solo un campo; enviar un campo opcional vacío o `null` | Los demás campos no cambian; el campo opcional vacío queda sin dato; el nombre no puede quedar vacío (`400`) | FR-006 |
| 12 | Actualizar con datos inválidos (nombre vacío) | `400`; el negocio no cambia | FR-002 |
| 13 | El responsable registra y luego modifica su ubicación | `200`; la consulta pública la muestra | HU-06 CA-02, FR-007 |
| 14 | Registrar una ubicación de más de 300 caracteres | `400`; la ubicación anterior se conserva | FR-007 |
| 15 | El responsable del negocio A intenta actualizar, ubicar o cambiar el estado del negocio B | `403`; B no cambia; queda evento `ACCESO_RECHAZADO` con motivo `PERTENENCIA` | HU-06 CA-03, FR-013, SC-002 |
| 16 | Un Cliente intenta actualizar un negocio | `403` con motivo `ROL` | FR-014 |
| 17 | El responsable desactiva y reactiva su negocio | `200` en cada paso; el estado se refleja en la consulta | HU-07, FR-008, FR-009 |
| 18 | Pedir el estado que el negocio ya tiene | `200` sin cambios | FR-008 |
| 19 | Un negocio desactivado se consulta y se edita | La consulta devuelve `DESACTIVADO`; la edición se guarda y el estado no cambia | FR-012 |
| 20 | Un responsable cambia a otro rol (lo hace el Administrador) y luego intenta gestionar su negocio | `403`; el negocio conserva datos, estado y asociación | FR-016 |
| 21 | Revisar los eventos de seguridad generados | Hay `ACCESO_RECHAZADO` con usuario (si existe), operación, motivo y fecha y hora para sin sesión, rol y pertenencia | FR-015 |
| 22 | Dos actualizaciones simultáneas del mismo negocio, con campos distintos y con el mismo campo | Ambas terminan sin error; con campos distintos se conservan los dos cambios; con el mismo campo prevalece el último guardado | Caso límite de la spec, research §7 |
| 23 | Actualizar, ubicar o cambiar el estado de un negocio que no existe | `403`, indistinguible de hacerlo sobre un negocio ajeno | FR-013 |

## Verificación manual (SC-001 y SC-005)

Esta funcionalidad no incluye interfaz de usuario, por lo que los tiempos de uso por personas no se pueden medir de forma automática. Con el servicio en marcha y las migraciones aplicadas, un recorrido con `curl` de los 23 escenarios (registro del negocio, consulta, actualización, ubicación, cambio de estado y los rechazos por rol, pertenencia y sesión) devolvió en cada paso el código esperado por el contrato, y cada operación tardó entre 6 y 17 ms, muy por debajo de los 3 minutos (SC-001) y 1 minuto (SC-005) de los criterios. Una medición con personas queda para cuando exista un cliente web.

## Criterio de finalización

- Los 23 escenarios pasan y SC-001 a SC-006 se pueden demostrar (SC-001 y SC-005 en cuanto a tiempos, de forma manual).
- Los documentos RF-06 a RF-10, HU-05 a HU-08, SDD §11.2 y ADR-006 siguen coincidiendo con lo implementado (Principio X).
