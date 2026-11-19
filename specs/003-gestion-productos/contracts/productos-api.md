# Contrato: API de Productos

**Spec**: [../spec.md](../spec.md) · **Modelo**: [../data-model.md](../data-model.md)

Interfaz expuesta por la capa de Presentación del módulo Productos. Formato JSON. La sesión viaja
en la cookie `HttpOnly` de la funcionalidad 001; todas las rutas exigen sesión válida y rol
`NEGOCIO_VENDEDOR`.

## Operaciones

| Operación | Método y ruta | Acceso | Requisitos |
|-----------|---------------|--------|------------|
| Registrar producto | `POST /productos` | `NEGOCIO_VENDEDOR` con negocio propio | RF-11, RF-15, RF-16, HU-09, FR-001 a FR-007 |
| Consultar un producto propio | `GET /productos/{id}` | `NEGOCIO_VENDEDOR`, responsable del negocio del producto | A-8, FR-013 |
| Actualizar información, categoría y precio | `PATCH /productos/{id}` | `NEGOCIO_VENDEDOR`, responsable del negocio del producto | RF-12, RF-14, RF-15, HU-10, FR-004, FR-005, FR-008 |
| Activar o desactivar | `PUT /productos/{id}/estado` | `NEGOCIO_VENDEDOR`, responsable del negocio del producto | RF-13, HU-11, FR-009 |
| Publicar o despublicar | `PUT /productos/{id}/publicacion` | `NEGOCIO_VENDEDOR`, responsable del negocio del producto | RF-17, HU-12, FR-010 |

## Representación del producto

Respuesta común de todas las operaciones (sin datos del responsable):

```json
{
  "id": "string",
  "negocioId": "string",
  "nombre": "string",
  "descripcion": "string | null",
  "categoria": "string | null",
  "precio": "string | null",
  "estado": "ACTIVO | DESACTIVADO",
  "publicado": true
}
```

- `precio` es una cadena decimal con punto y hasta 2 decimales (por ejemplo `"12.50"`), o `null`
  si no se ha establecido. Se envía y se recibe igual (cadena, no número JSON).
- `categoria` es uno de los códigos de la lista predefinida (abajo) o `null`.

### Categorías válidas al enviar

`ALIMENTOS`, `BEBIDAS`, `ROPA_Y_CALZADO`, `ELECTRONICA`, `HOGAR`, `SALUD_Y_BELLEZA`,
`LIBROS_Y_PAPELERIA`, `JUGUETES`, `MASCOTAS`, `OTROS`. (Valor inicial, ver
[research.md](../research.md) §5.)

## Detalle

### `POST /productos`

Solicitud: `{ "nombre": string, "descripcion"?: string, "categoria"?: string, "precio"?: string }`
(el negocio, la actividad y la publicación no se envían: el producto se asocia al negocio del
usuario de la sesión, nace `ACTIVO` y no publicado).

- `201`: producto creado; cuerpo = representación del producto.
- `400`: nombre ausente o vacío, datos que exceden el largo, categoría fuera de la lista, precio
  inválido (cero, negativo, no numérico, con más de 2 decimales o sobre 999 999,99), o campos no
  declarados (por ejemplo `negocioId`, `estado`, `publicado`); indica los campos a corregir.
- `401`: sin sesión válida.
- `403`: el rol no es `NEGOCIO_VENDEDOR`, o el usuario no tiene negocio registrado.

### `GET /productos/{id}`

- `200`: representación del producto, también si está desactivado o no publicado.
- `401`: sin sesión válida.
- `403`: el rol no es `NEGOCIO_VENDEDOR`, o el producto no es de su negocio (también cuando no
  existe o el identificador no tiene formato válido, para no revelar su existencia).

### `PATCH /productos/{id}`

Solicitud: cualquier subconjunto de `{ "nombre", "descripcion", "categoria", "precio" }`. Un campo
opcional enviado vacío (`""` o `null`) queda sin dato (`precio: null` quita el precio); el nombre no
puede quedar vacío. Solo se modifican los campos enviados.

- `200`: producto actualizado; cuerpo = representación del producto. La actividad y la publicación
  no cambian. Funciona con el producto desactivado o publicado.
- `400`: datos inválidos, categoría fuera de la lista, precio inválido, quitar el precio a un
  producto publicado, o campos no declarados (por ejemplo `estado`, `publicado`, `negocioId`); el
  producto no cambia.
- `401` / `403`: como en `GET /productos/{id}`.

### `PUT /productos/{id}/estado`

Solicitud: `{ "estado": "ACTIVO" | "DESACTIVADO" }`.

- `200`: el producto queda en el estado indicado (también si ya lo tenía); cuerpo = representación
  del producto. La publicación y la información no cambian.
- `400`: valor de estado no válido.
- `401` / `403`: como en `GET /productos/{id}`.

### `PUT /productos/{id}/publicacion`

Solicitud: `{ "publicado": boolean }`.

- `200`: el producto queda publicado o no publicado según se indique (también si ya lo estaba);
  cuerpo = representación del producto. La actividad, la información y el precio no cambian. Un
  producto desactivado puede publicarse.
- `400`: `publicado` ausente o no booleano; o se pide publicar un producto sin precio (indica que
  falta el precio y el producto permanece no publicado).
- `401` / `403`: como en `GET /productos/{id}`.

## Reglas transversales

- Toda ruta responde `401` sin sesión válida y `403` si el rol o la pertenencia no lo permiten
  (FR-014, FR-015); las guardias son solo una primera barrera, el caso de uso vuelve a decidir con
  la política de acceso.
- Cada rechazo `401` o `403` genera un evento `ACCESO_RECHAZADO` con la operación y el motivo
  (`SIN_SESION`, `ROL`, `PERTENENCIA`) (FR-016).
- Un producto ajeno, inexistente o con identificador inválido se rechaza siempre con `403`, nunca
  con `404` (A-9).
- Ninguna respuesta incluye el identificador del usuario responsable ni datos de su cuenta
  (FR-018). `negocioId` es el identificador público del negocio.
- Los mensajes de error son claros y no revelan información interna.
- Fuera del entorno local, las solicitudes que no lleguen por HTTPS se rechazan (RNF-12).

## Contrato para otros módulos (interno)

- **Negocios → Productos**: `negocios/index.ts` exporta además de `NegociosModule` el caso de uso
  `ObtenerNegocioDelResponsable.ejecutar(usuarioId): Promise<string | null>` (identificador del
  negocio del responsable o `null`), de solo lectura.
- **Productos → otros módulos**: `productos/index.ts` exporta únicamente `ProductosModule`. Cómo
  consultarán catálogo, carrito e inventario el estado de actividad, la publicación y el precio de
  un producto se define cuando esos módulos lo requieran.
