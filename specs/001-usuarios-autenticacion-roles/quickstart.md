# Quickstart de validación: Usuarios, autenticación y control de acceso por roles

**Spec**: [spec.md](spec.md) · **Contrato**: [contracts/usuarios-api.md](contracts/usuarios-api.md) · **Modelo**: [data-model.md](data-model.md)

Guía para comprobar de punta a punta que la funcionalidad cumple la especificación. Todos
los comandos se ejecutan desde `backend/`.

## Prerrequisitos

- Node.js 22 LTS o superior (se validó con Node 24) y PostgreSQL 13 o superior (se validó con 18).
- Variables de entorno: copiar `.env.example` a `.env` y ajustar la conexión, la base de
  pruebas (`BD_NOMBRE_PRUEBAS`) y el correo y contraseña del primer Administrador.
- **PostgreSQL sin Docker (opcional)**: `npm run bd:local` levanta un servidor PostgreSQL local
  (paquete `embedded-postgres`) con los datos de `.env`; déjelo corriendo en su propia terminal.
  Si ya dispone de PostgreSQL, ignórelo y apunte `.env` a su servidor. Las bases de datos de
  desarrollo y de pruebas deben existir; las pruebas crean la de pruebas si falta.

## Preparación

1. Instalar dependencias: `npm install` (si npm lo solicita, aprobar el script de instalación
   de `argon2` con `npm approve-scripts argon2`).
2. Aplicar las migraciones a la base de datos: `npm run migration:run`.
3. Crear el primer Administrador: `npm run admin:crear`. Ejecutarlo **una segunda vez debe
   rechazarse** con el mensaje «Ya existe un Administrador…» y código de salida 1 (FR-015).
4. Iniciar el servicio: `npm run start:dev` (escucha en `http://localhost:3000`; en
   `ENTORNO=local` acepta HTTP, en cualquier otro entorno exige HTTPS; detrás de un proxy inverso que termine TLS, defina
   `CONFIANZA_PROXY=true`).

## Pruebas automáticas

| Comando | Qué ejecuta |
|---------|-------------|
| `npm run test:unit` | **Unitarias** (sin base de datos ni red): reglas de dominio, política de acceso y casos de uso con puertos simulados. |
| `npm run test:integration` | **Integración**: la API completa y el script del primer Administrador contra PostgreSQL de pruebas. |
| `npm run test:concurrency` | **Concurrencia**: registros simultáneos con el mismo correo (FR-002) y dos Administradores quitándose el rol a la vez (FR-014b). |
| `npm run lint` | Reglas de capas y de módulos (Principios III y IV), con ESLint. |

Resultado esperado: todas pasan y cada prueba indica el HU/RF que cubre (Principio VIII).

## Escenarios de validación (un escenario por criterio de aceptación)

| # | Escenario | Resultado esperado | Cubre |
|---|-----------|--------------------|-------|
| 1 | Registrar un usuario con datos válidos | `201`, rol `CLIENTE` | HU-01, FR-001, FR-014 |
| 2 | Registrar con correo repetido | `409`; solo existe un usuario | HU-01, FR-002 |
| 3 | Registrar con datos faltantes o inválidos | `400` indicando qué corregir | FR-002 |
| 4 | Registrar enviando un campo de rol (cualquier valor) | `400`; no se crea el usuario | FR-014 |
| 5 | Iniciar sesión con credenciales correctas | `200` y acceso a `GET /usuarios/yo` | HU-02, FR-003 |
| 6 | Iniciar sesión con credenciales incorrectas | `401` genérico | HU-02, FR-003c |
| 7 | Cerrar sesión y reusar la misma cookie | `204` y luego `401` | HU-02, SC-005 |
| 8 | Dejar la sesión inactiva más de 30 min (reloj simulado) y reusarla | `401` | FR-003b |
| 9 | Una solicitud activa renueva la inactividad | La sesión sigue válida pasado el periodo original | FR-003b |
| 10 | 5 fallos seguidos y luego la contraseña correcta | `401` idéntico al fallo; pasados 15 min entra | FR-003c |
| 11 | Mismo escenario con un correo no registrado | Respuesta indistinguible del caso anterior | FR-003c |
| 12 | Consultar el perfil propio | `200` sin credenciales | HU-03, FR-005, FR-012 |
| 13 | Modificar el perfil propio con datos válidos / inválidos | `200` y cambio visible / `400` sin cambio | HU-03 |
| 14 | Evaluar con la política el perfil de otro usuario (prueba unitaria); verificar que las rutas de perfil solo operan sobre el usuario de la sesión | La política rechaza el perfil ajeno; no existe ruta con otro id | FR-006 |
| 15 | Acceder a rutas protegidas sin sesión | `401` | HU-02 CA-03, FR-004 |
| 16 | Cada rol intenta una operación permitida y una no permitida; además, la política rechaza a un actor Negocio/Vendedor sobre un recurso de otro negocio (prueba unitaria) | Permitida funciona; no permitida `403`; recurso de otro negocio rechazado | HU-04, FR-008, FR-010, SC-002, SC-003 |
| 17 | Un usuario que no es Administrador intenta cambiar un rol | `403` | FR-011 |
| 18 | Un Administrador cambia el rol de otro usuario | `200`; el nuevo rol rige en la siguiente solicitud del afectado | FR-014 |
| 19 | Un Administrador intenta cambiar su propio rol | `403` | FR-014b |
| 20 | Intentar dejar al sistema sin Administradores | `403`; siempre queda al menos uno | FR-014b |
| 21 | Revisar eventos de seguridad generados | Hay evento con usuario (cuando existe), fecha y hora para registro, inicio/cierre de sesión, rechazo (credenciales, sin sesión, rol, pertenencia), bloqueo, cambio de rol y perfil; ninguno contiene contraseñas | FR-013, FR-012 |
| 22 | Iniciar sesión dos veces con el mismo usuario y cerrar solo una | Dos sesiones independientes; la otra sigue válida | Caso límite de sesión activa |
| 23 | Revisar la cookie de sesión y una solicitud no HTTPS fuera del entorno local | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`; solicitud no HTTPS rechazada o redirigida | RNF-12 |

## Dónde se verifica cada escenario

| Escenarios | Pruebas |
|------------|---------|
| 1 a 4 | `tests/integration/usuarios/registro.e2e-spec.ts`, `tests/unit/usuarios/dominio/usuario.spec.ts` |
| 5 a 11, 15, 22 | `tests/integration/usuarios/sesion.e2e-spec.ts`, `tests/unit/usuarios/aplicacion/autenticacion.spec.ts`, `tests/unit/usuarios/dominio/{sesion,intento-acceso}.spec.ts` |
| 12 a 14 | `tests/integration/usuarios/perfil.e2e-spec.ts`, `tests/unit/usuarios/aplicacion/perfil.spec.ts` |
| 16 | `tests/integration/usuarios/roles.e2e-spec.ts`, `tests/unit/usuarios/dominio/politica-acceso.spec.ts` |
| 17 a 20 | `tests/integration/usuarios/roles.e2e-spec.ts`, `tests/unit/usuarios/aplicacion/cambiar-rol.spec.ts`, `tests/concurrency/cambio-rol-concurrente.spec.ts` |
| 21 | `tests/integration/usuarios/eventos-seguridad.e2e-spec.ts` |
| 23 | `tests/integration/usuarios/seguridad-transporte.e2e-spec.ts` |
| FR-015 | `tests/integration/usuarios/primer-administrador.spec.ts` |

## Verificación manual (SC-001 y SC-006)

Esta funcionalidad no incluye interfaz de usuario, por lo que los tiempos de uso por
personas (SC-001, SC-006) no se pueden medir de forma automática. Con el servicio en marcha,
el recorrido registro → inicio de sesión → consulta y modificación del perfil → cierre de sesión
se completó con `curl` en menos de un segundo en total (registro ≈ 0,13 s, inicio de sesión ≈
0,11 s, consulta y modificación de perfil ≈ 0,01 s cada una), muy por debajo de los 2 minutos
y 1 minuto de los criterios. Una medición con personas queda para cuando exista un cliente web.

## Criterio de finalización

- Los 23 escenarios pasan y SC-001 a SC-006 se pueden demostrar (SC-001 y SC-006, de forma manual).
- Los documentos RF-04, RF-93, RF-96, HU-01, HU-02, HU-04 y HU-57, así como ADR-006, ADR-009 y el SDD,
  siguen coincidiendo con lo implementado (Principio X).
