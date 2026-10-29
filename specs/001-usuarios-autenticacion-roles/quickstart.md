# Quickstart de validación: Usuarios, autenticación y control de acceso por roles

**Spec**: [spec.md](spec.md) · **Contrato**: [contracts/usuarios-api.md](contracts/usuarios-api.md) · **Modelo**: [data-model.md](data-model.md)

Guía para comprobar de punta a punta que la funcionalidad cumple la especificación. Los
comandos concretos se fijarán al crear el proyecto (`backend/`) en la fase de tareas.

## Prerrequisitos

- Node.js 22 LTS y PostgreSQL disponibles.
- Una base de datos de pruebas vacía y sus variables de entorno (conexión, correo y
  contraseña del primer Administrador).
- Migraciones aplicadas.

## Preparación

1. Instalar dependencias de `backend/`.
2. Aplicar las migraciones a la base de datos de pruebas.
3. Ejecutar el script `crear-primer-administrador` y verificar que **una segunda
   ejecución se rechaza** (FR-015).
4. Iniciar el servicio en modo de pruebas.

## Pruebas automáticas

- **Unitarias** (sin base de datos ni red): reglas de dominio, política de acceso y casos
  de uso con puertos simulados.
- **Integración**: la API contra PostgreSQL de pruebas.
- **Concurrencia**: dos registros simultáneos con el mismo correo; exactamente uno se crea (FR-002).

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

## Criterio de finalización

- Los 23 escenarios pasan y SC-001 a SC-006 se pueden demostrar (SC-001 y SC-006, de forma manual).
- Los documentos RF-04, RF-93, RF-96, HU-01, HU-02, HU-04 y HU-57, así como ADR-006, ADR-009 y el SDD,
  siguen coincidiendo con lo implementado (Principio X).
