# Data Model: Gestión de negocios

**Date**: 2026-11-02 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Modelo conceptual. Las reglas pertenecen al Dominio; la persistencia en PostgreSQL es
responsabilidad de Infraestructura (ADR-002).

## Entidades

### Negocio

| Campo | Descripción | Reglas |
|-------|-------------|--------|
| id | Identificador interno único | Generado por el sistema; es la referencia pública del negocio |
| responsableId | Usuario responsable | Obligatorio, **único** (un negocio por usuario, FR-004). Identificador de otro módulo, sin clave foránea. No forma parte de la información pública |
| nombre | Nombre del negocio | Obligatorio, 1 a 120 caracteres tras recortar espacios; no es único |
| descripcion | Descripción | Opcional, hasta 1000 caracteres |
| categoria | Categoría | Opcional, texto libre, hasta 80 caracteres |
| horarioAtencion | Horario de atención | Opcional, texto libre, hasta 200 caracteres |
| contacto | Información de contacto | Opcional, texto libre, hasta 200 caracteres |
| ubicacion | Dirección en texto | Opcional, hasta 300 caracteres; nula mientras no se registre (FR-007) |
| estado | Estado | Exactamente uno de `ACTIVO`, `DESACTIVADO` (FR-005) |
| creadoEn / actualizadoEn | Marcas de tiempo | Generadas por el sistema |

**Invariantes**:
- Un usuario es responsable de como máximo un negocio.
- Todo negocio tiene un estado; al registrarse es `ACTIVO`.
- Un texto opcional enviado vacío o solo con espacios equivale a "sin dato" (nulo).
- La actualización parcial modifica únicamente los campos enviados; si algún dato es inválido no cambia nada. Dos ediciones simultáneas de campos distintos conservan ambos cambios; sobre el mismo campo prevalece el último guardado.
- Operar (actualizar, ubicar, cambiar estado) sobre un negocio inexistente se rechaza igual que sobre uno ajeno (`PERTENENCIA`), sin revelar su existencia.
- Solo el responsable puede cambiar la información, la ubicación y el estado del negocio.

### Información pública del negocio (vista, no se persiste)

Proyección del negocio que devuelve la consulta: `id`, `nombre`, `descripcion`, `categoria`,
`horarioAtencion`, `contacto`, `ubicacion` (nula si no está registrada) y `estado`. **Nunca**
incluye `responsableId`, credenciales, correo de acceso ni rol del responsable (FR-011).

### Actor (valor del módulo Usuarios, no se persiste)

Ya definido en la funcionalidad 001 (`usuarioId`, `rol`, `negocioId` opcional). Negocios completa
el `negocioId` consultando su repositorio por responsable antes de invocar la política de acceso.

## Relaciones

```text
Usuario (módulo Usuarios) 1 ───── 0..1 Negocio   (por responsableId; sin clave foránea)
Evento de seguridad (módulo Auditoría): rechazos de estas operaciones, con usuario si existe
```

## Transiciones y reglas de acceso

- **Estado**: `ACTIVO` ⇄ `DESACTIVADO`, solo por el responsable. Pedir el estado actual no cambia
  nada y no es un error. Un negocio desactivado conserva su información y sigue siendo
  consultable con su estado (FR-012).
- **Política de acceso** (se amplía `Operacion` del módulo Usuarios; las existentes no cambian):

| Operación | Rol permitido | Pertenencia |
|-----------|---------------|-------------|
| `REGISTRAR_NEGOCIO` | `NEGOCIO_VENDEDOR` | No aplica (aún no existe el negocio); la unicidad la resuelve el caso de uso y la base |
| `ACTUALIZAR_NEGOCIO` (información y ubicación) | `NEGOCIO_VENDEDOR` | El negocio es el del actor |
| `CAMBIAR_ESTADO_NEGOCIO` | `NEGOCIO_VENDEDOR` | El negocio es el del actor |
| `CONSULTAR_NEGOCIO` | Cualquier rol autenticado | Ninguna: cualquier negocio (información pública), también para un Negocio/Vendedor respecto del negocio de otro. Es la única operación exenta de la regla genérica de pertenencia por negocio |

- **Motivos de rechazo** (reutilizan los de la funcionalidad 001): sin actor → `SIN_SESION`; rol no
  admitido → `ROL`; negocio que no es el del actor → `PERTENENCIA`.
- **Cambio de rol del responsable**: el nuevo rol rige en su siguiente solicitud; el negocio
  conserva información, estado y asociación (FR-016).
