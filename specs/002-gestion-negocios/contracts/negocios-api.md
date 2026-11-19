# Contrato: API de Negocios

**Spec**: [../spec.md](../spec.md) · **Modelo**: [../data-model.md](../data-model.md)

Interfaz expuesta por la capa de Presentación del módulo Negocios. Formato JSON. La sesión
viaja en la cookie `HttpOnly` de la funcionalidad 001; todas las rutas exigen sesión válida.

## Operaciones

| Operación | Método y ruta | Acceso | Requisitos |
|-----------|---------------|--------|------------|
| Registrar negocio | `POST /negocios` | `NEGOCIO_VENDEDOR` | RF-06, HU-05, FR-001 a FR-004 |
| Consultar información pública | `GET /negocios/{id}` | Cualquier usuario autenticado, de cualquier rol | RF-10, RF-08, HU-08, FR-010 a FR-012 |
| Actualizar información | `PATCH /negocios/{id}` | `NEGOCIO_VENDEDOR`, responsable del negocio | RF-07, HU-06, FR-006 |
| Registrar o modificar ubicación | `PUT /negocios/{id}/ubicacion` | `NEGOCIO_VENDEDOR`, responsable del negocio | RF-08, HU-06, FR-007 |
| Activar o desactivar | `PUT /negocios/{id}/estado` | `NEGOCIO_VENDEDOR`, responsable del negocio | RF-09, HU-07, FR-008 |

## Representación del negocio

Respuesta común de las operaciones que devuelven un negocio (información pública, sin datos del responsable):

```json
{
  "id": "string",
  "nombre": "string",
  "descripcion": "string | null",
  "categoria": "string | null",
  "horarioAtencion": "string | null",
  "contacto": "string | null",
  "ubicacion": "string | null",
  "estado": "ACTIVO | DESACTIVADO"
}
```

## Detalle

### `POST /negocios`

Solicitud: `{ "nombre": string, "descripcion"?: string, "categoria"?: string, "horarioAtencion"?: string, "contacto"?: string }` (la ubicación y el estado no se envían al registrar).

- `201`: negocio creado, `estado` `ACTIVO`, asociado al usuario de la sesión; cuerpo = representación del negocio.
- `400`: nombre ausente o vacío, datos que exceden el largo permitido, o campos no declarados (por ejemplo `estado`, `ubicacion`, `responsableId`); indica los campos a corregir.
- `401`: sin sesión válida.
- `403`: el rol no es `NEGOCIO_VENDEDOR`.
- `409`: el usuario ya tiene un negocio (un negocio por usuario).

### `GET /negocios/{id}`

- `200`: representación del negocio, también para un Negocio/Vendedor que consulta el negocio de otro (solo lectura). `ubicacion` es `null` mientras no se haya registrado. Un negocio `DESACTIVADO` se devuelve igual, con su estado.
- `401`: sin sesión válida.
- `404`: el negocio no existe (también si el identificador no tiene formato válido).

### `PATCH /negocios/{id}`

Solicitud: cualquier subconjunto de `{ "nombre", "descripcion", "categoria", "horarioAtencion", "contacto" }`. Un campo opcional enviado vacío (`""` o `null`) lo deja sin dato; el nombre no puede quedar vacío. Solo se modifican los campos enviados.

- `200`: negocio actualizado; cuerpo = representación del negocio. Funciona también con el negocio desactivado.
- `400`: datos inválidos o campos no declarados (por ejemplo `ubicacion`, `estado`); el negocio no cambia.
- `401`: sin sesión válida (se indica que se requiere iniciar sesión).
- `403`: el rol no es `NEGOCIO_VENDEDOR`, o el negocio no es el del usuario (también cuando el negocio no existe, para no revelar su existencia) (se indica que no tiene permiso).

### `PUT /negocios/{id}/ubicacion`

Solicitud: `{ "ubicacion": string | null }` (`null` o texto vacío la elimina).

- `200`: ubicación guardada; cuerpo = representación del negocio.
- `400`: texto de más de 300 caracteres o cuerpo mal formado; la ubicación anterior se conserva.
- `401` / `403`: como en `PATCH /negocios/{id}`.

### `PUT /negocios/{id}/estado`

Solicitud: `{ "estado": "ACTIVO" | "DESACTIVADO" }`.

- `200`: el negocio queda en el estado indicado (también si ya lo tenía); cuerpo = representación del negocio.
- `400`: valor de estado no válido.
- `401` / `403`: como en `PATCH /negocios/{id}`.

## Reglas transversales

- Toda ruta responde `401` sin sesión válida y `403` si el rol o la pertenencia no lo permiten (FR-014, FR-013); las guardias son solo una primera barrera, el caso de uso vuelve a decidir con la política de acceso.
- Cada rechazo `401` o `403` genera un evento `ACCESO_RECHAZADO` con la operación y el motivo (`SIN_SESION`, `ROL`, `PERTENENCIA`) (FR-015).
- Ninguna respuesta incluye el identificador del responsable ni datos del usuario (FR-011).
- Los mensajes de error son claros y no revelan información interna.
- Fuera del entorno local, las solicitudes que no lleguen por HTTPS se rechazan (RNF-12).

## Contrato para otros módulos (interno)

El módulo `negocios/index.ts` exporta `NegociosModule` y el caso de uso de solo lectura
`ObtenerNegocioDelResponsable.ejecutar(usuarioId): Promise<string | null>` (identificador del negocio del
responsable o `null`), que usa el módulo Productos (funcionalidad 003). Inventario y Pedidos definirán qué
más necesitan cuando se implementen.
