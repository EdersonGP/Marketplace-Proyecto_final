# Data Model: Gestión de productos

**Date**: 2026-11-04 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Modelo conceptual. Las reglas pertenecen al Dominio; la persistencia en PostgreSQL es
responsabilidad de Infraestructura (ADR-002).

## Entidades

### Producto

| Campo | Descripción | Reglas |
|-------|-------------|--------|
| id | Identificador interno único | Generado por el sistema; es la referencia pública del producto |
| negocioId | Negocio al que pertenece | Obligatorio, inmutable. Se toma del negocio del usuario de la sesión, nunca de la entrada (FR-002). Identificador de otro módulo, sin clave foránea |
| nombre | Nombre del producto | Obligatorio, 1 a 120 caracteres tras recortar espacios; no es único (A-3) |
| descripcion | Descripción | Opcional, hasta 1000 caracteres |
| categoria | Categoría | Opcional; código de la lista predefinida (ver abajo); como máximo una (FR-005, A-13) |
| precio | Precio | Opcional (nulo hasta que se establezca); mayor que 0, hasta 2 decimales, máximo 999 999,99 (FR-004, A-4). `numeric(8,2)` en la base; `Precio` en centavos enteros en el dominio |
| estado | Estado de actividad | Exactamente uno de `ACTIVO`, `DESACTIVADO` (FR-006). Al registrarse: `ACTIVO` |
| publicado | Estado de publicación | Booleano (FR-007). Al registrarse: `false` |
| creadoEn / actualizadoEn | Marcas de tiempo | Generadas por el sistema; `actualizadoEn` solo cambia cuando cambia algún dato |

**Invariantes**:
- Todo producto pertenece a exactamente un negocio y no cambia de negocio (A-1).
- **Un producto publicado siempre tiene precio** (D-2): no se publica sin precio y no se quita el precio a un producto publicado. Se garantiza en el dominio y con una restricción de la base (`publicado = false OR precio IS NOT NULL`).
- La actividad y la publicación son independientes (D-1): un producto desactivado puede estar publicado y uno activo puede no estarlo.
- Un texto opcional enviado vacío o solo con espacios equivale a «sin dato» (nulo).
- La actualización parcial modifica únicamente los campos enviados; si algún dato es inválido no cambia nada. Dos ediciones simultáneas de campos distintos conservan ambos cambios; sobre el mismo campo prevalece el último guardado.
- Actualizar información o precio no cambia la actividad ni la publicación, y cambiar una de ellas no cambia la información ni el precio (FR-012).
- Pedir la actividad o la publicación que el producto ya tiene no cambia nada y no es un error (FR-009, FR-010).
- Operar sobre un producto inexistente se rechaza igual que sobre uno ajeno (`PERTENENCIA`), sin revelar su existencia (A-9).
- Solo el responsable del negocio puede registrar y gestionar sus productos.

### Categorías (lista predefinida, valor del dominio, no se persiste como tabla)

Códigos válidos al *enviar* una categoría (D-3; ver [research.md](research.md) §5, valor inicial
sujeto a revisión):

`ALIMENTOS`, `BEBIDAS`, `ROPA_Y_CALZADO`, `ELECTRONICA`, `HOGAR`, `SALUD_Y_BELLEZA`,
`LIBROS_Y_PAPELERIA`, `JUGUETES`, `MASCOTAS`, `OTROS`.

La lista es la misma para todos los negocios y no se administra en esta funcionalidad. La base no
restringe los valores: si la lista cambia, los productos conservan la categoría que ya tienen
(A-12).

### Producto de gestión (vista, no se persiste)

Proyección que devuelven todas las operaciones: `id`, `negocioId`, `nombre`, `descripcion`,
`categoria`, `precio` (cadena decimal, p. ej. `"12.50"`, o `null`), `estado` y `publicado`.
**Nunca** incluye el identificador del usuario responsable, credenciales, correo de acceso ni rol
(FR-018).

### Actor (valor del módulo Usuarios, no se persiste)

Ya definido en la funcionalidad 001 (`usuarioId`, `rol`, `negocioId` opcional). Productos completa
el `negocioId` mediante el contrato público de Negocios (`ObtenerNegocioDelResponsable`) antes de
invocar la política de acceso.

## Relaciones

```text
Usuario (módulo Usuarios) 1 ───── 0..1 Negocio (módulo Negocios, por responsableId)
Negocio 1 ───── 0..* Producto                   (por negocioId; sin clave foránea)
Evento de seguridad (módulo Auditoría): rechazos de estas operaciones, con usuario si existe
```

## Transiciones y reglas de acceso

- **Actividad**: `ACTIVO` ⇄ `DESACTIVADO`, solo por el responsable; independiente de la publicación.
- **Publicación**: no publicado ⇄ publicado, solo por el responsable; publicar exige precio.
- **Política de acceso** (se amplía `Operacion` del módulo Usuarios; las existentes no cambian):

| Operación | Rol permitido | Pertenencia |
|-----------|---------------|-------------|
| `REGISTRAR_PRODUCTO` | `NEGOCIO_VENDEDOR` | El actor tiene negocio propio; si no, `PERTENENCIA` (A-10) |
| `ACTUALIZAR_PRODUCTO` (información, categoría y precio) | `NEGOCIO_VENDEDOR` | El producto es del negocio del actor |
| `CAMBIAR_ESTADO_PRODUCTO` (activar/desactivar) | `NEGOCIO_VENDEDOR` | El producto es del negocio del actor |
| `CAMBIAR_PUBLICACION_PRODUCTO` (publicar/despublicar) | `NEGOCIO_VENDEDOR` | El producto es del negocio del actor |
| `CONSULTAR_PRODUCTO` (consulta de gestión) | `NEGOCIO_VENDEDOR` | El producto es del negocio del actor |

- **Motivos de rechazo** (reutilizan los de la funcionalidad 001): sin actor → `SIN_SESION`; rol no
  admitido → `ROL`; producto que no es del negocio del actor, inexistente o actor sin negocio →
  `PERTENENCIA`.
- **Cambio de rol del responsable**: el nuevo rol rige en su siguiente solicitud; los productos
  conservan información, precio, estados y asociación (FR-017).
- **Negocio desactivado**: no restringe la gestión de sus productos (A-6).

## Contrato público nuevo de Negocios

`ObtenerNegocioDelResponsable.ejecutar(usuarioId): Promise<string | null>`, exportado por
`negocios/index.ts`. Devuelve el identificador del negocio del que el usuario es responsable o
`null`. Es de solo lectura, no devuelve datos del negocio ni del responsable y no consulta el
estado del negocio.
