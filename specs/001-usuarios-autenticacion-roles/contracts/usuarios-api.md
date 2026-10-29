# Contrato: API de Usuarios y autenticación

**Spec**: [../spec.md](../spec.md) · **Modelo**: [../data-model.md](../data-model.md)

Interfaz expuesta por la capa de Presentación del módulo. Formato JSON. La sesión viaja
en una cookie `HttpOnly` establecida por el servidor; no se devuelve en el cuerpo.

## Operaciones

| Operación | Método y ruta | Acceso | Requisitos |
|-----------|---------------|--------|------------|
| Registrar usuario | `POST /auth/registro` | Público | RF-01, FR-001, FR-002, FR-014 |
| Iniciar sesión | `POST /auth/sesion` | Público | RF-02, FR-003, FR-003c |
| Cerrar sesión | `DELETE /auth/sesion` | Autenticado | RF-02, FR-003 |
| Consultar perfil propio | `GET /usuarios/yo` | Autenticado | RF-03, FR-005 |
| Modificar perfil propio | `PATCH /usuarios/yo` | Autenticado | RF-03, FR-005 |
| Cambiar rol de un usuario | `PUT /usuarios/{id}/rol` | `ADMINISTRADOR` | RF-04, RF-96, FR-014, FR-014b |

## Detalle

### `POST /auth/registro`

Solicitud: `{ "correo": string, "contrasena": string, "nombreCompleto": string, "telefono"?: string }`

- `201`: `{ "id": string, "correo": string, "nombreCompleto": string, "rol": "CLIENTE" }`
- `400`: datos obligatorios faltantes o inválidos, o cuerpo que incluye un campo de rol (el rol nunca proviene del registro público, FR-014); indica los campos a corregir.
- `409`: el correo ya está registrado.

### `POST /auth/sesion`

Solicitud: `{ "correo": string, "contrasena": string }`

- `200`: sesión iniciada; cookie `HttpOnly`, `Secure` (fuera de entorno local) y `SameSite=Lax` establecida; cuerpo `{ "id": string, "correo": string, "rol": string }`. Cada inicio crea una sesión nueva e independiente.
- `401`: credenciales incorrectas **o** acceso bloqueado temporalmente; el cuerpo y el código son idénticos en ambos casos y para correos registrados y no registrados (FR-003c).

### `DELETE /auth/sesion`

- `204`: sesión cerrada; la cookie deja de ser válida.
- `401`: sin sesión válida.

### `GET /usuarios/yo`

- `200`: `{ "id", "correo", "nombreCompleto", "telefono", "rol" }` (sin credenciales).
- `401`: sin sesión válida o vencida.

### `PATCH /usuarios/yo`

Solicitud: `{ "nombreCompleto"?: string, "telefono"?: string }` (el correo y el rol no son editables aquí).

- `200`: perfil actualizado.
- `400`: datos inválidos; el perfil no cambia.
- `401`: sin sesión válida.

### `PUT /usuarios/{id}/rol`

Solicitud: `{ "rol": "CLIENTE" | "NEGOCIO_VENDEDOR" | "REPARTIDOR" | "ADMINISTRADOR" }`

- `200`: rol actualizado; se aplica desde la siguiente solicitud del usuario afectado.
- `400`: rol no válido.
- `401`: sin sesión válida.
- `403`: el actor no es Administrador, intenta cambiar su propio rol, o el cambio dejaría al sistema sin Administrador.
- `404`: usuario inexistente.

## Reglas transversales

- Toda ruta no pública responde `401` sin sesión válida y `403` si el rol o la pertenencia no lo permiten (FR-008, FR-009).
- Fuera del entorno local, las solicitudes que no lleguen por HTTPS se rechazan o redirigen (RNF-12).
- Cada rechazo `401` o `403` genera un evento `ACCESO_RECHAZADO` con el motivo (FR-013).
- Ninguna respuesta ni registro contiene contraseñas, hashes ni el identificador completo de sesión (FR-012).
- Los mensajes de error son claros para el usuario y no revelan información interna.

## Contrato para otros módulos (interno)

El módulo expone a los demás módulos, sin acoplarlos a NestJS ni a PostgreSQL:

- `Actor`: `{ usuarioId, rol }`, obtenido de la sesión validada.
- `PoliticaAcceso.permitir(actor, operación, recurso)`: decisión de rol y pertenencia que cada caso de uso no público debe consultar (ADR-006).
- Los demás módulos acceden a este módulo solo mediante su `index.ts`.
