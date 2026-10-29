# Data Model: Usuarios, autenticación y control de acceso por roles

**Date**: 2026-10-29 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Modelo conceptual. Las reglas pertenecen al Dominio; la persistencia en PostgreSQL es
responsabilidad de Infraestructura (ADR-002).

## Entidades

### Usuario

| Campo | Descripción | Reglas |
|-------|-------------|--------|
| id | Identificador interno único | Generado por el sistema |
| correo | Identificador de acceso | Obligatorio, formato válido, normalizado (minúsculas, sin espacios), **único** (FR-002) |
| credencial | Hash de la contraseña | Nunca se devuelve ni se registra (FR-012) |
| nombreCompleto | Nombre del usuario | Obligatorio, 1 a 120 caracteres |
| telefono | Teléfono de contacto | Opcional, formato razonable |
| rol | Rol asignado | Exactamente uno de `CLIENTE`, `NEGOCIO_VENDEDOR`, `REPARTIDOR`, `ADMINISTRADOR` (FR-007) |
| creadoEn / actualizadoEn | Marcas de tiempo | Generadas por el sistema |

**Invariantes**:
- El registro público siempre produce `CLIENTE` (FR-014).
- Un Administrador no puede cambiar su propio rol (FR-014b).
- Nunca puede quedar el sistema sin al menos un Administrador (FR-014b).
- La contraseña tiene entre 8 y 128 caracteres.

### Sesión

| Campo | Descripción | Reglas |
|-------|-------------|--------|
| id | Identificador opaco, no predecible | Valor aleatorio de alta entropía; se guarda solo su huella |
| usuarioId | Dueño de la sesión | Referencia a Usuario |
| creadaEn | Inicio de sesión | |
| ultimaActividadEn | Última solicitud válida | Se renueva con cada uso (FR-003b) |
| cerradaEn | Cierre voluntario | Nulo mientras la sesión está activa |

**Estados**: `ACTIVA` → `CERRADA` (cierre de sesión) o `VENCIDA` (inactividad de 30 min).
Una sesión cerrada o vencida no se reactiva (SC-005). Un usuario puede tener varias
sesiones activas a la vez; cada inicio de sesión crea una nueva.

### Intento de acceso

| Campo | Descripción | Reglas |
|-------|-------------|--------|
| correo | Correo normalizado intentado | Se registra aunque no exista el usuario |
| fallosConsecutivos | Contador | Se reinicia tras acceso correcto |
| bloqueadoHasta | Fin del bloqueo temporal | Nulo si no está bloqueado (FR-003c) |

### Evento de seguridad

| Campo | Descripción | Reglas |
|-------|-------------|--------|
| id | Identificador | |
| tipo | Tipo de evento | `USUARIO_REGISTRADO`, `SESION_INICIADA`, `SESION_CERRADA`, `ACCESO_RECHAZADO`, `BLOQUEO_TEMPORAL`, `ROL_CAMBIADO`, `PERFIL_ACTUALIZADO` |
| usuarioId | Usuario responsable | Nulo cuando no existe (por ejemplo, correo no registrado) |
| ocurridoEn | Fecha y hora | Obligatorio (RF-99) |
| detalle | Datos del evento | Sin contraseñas ni identificadores de sesión completos. En `ACCESO_RECHAZADO` incluye la operación y el motivo (`SIN_SESION`, `ROL`, `PERTENENCIA`, `CREDENCIALES`) |

Los tipos de evento los define el módulo Usuarios; el módulo Auditoría solo recibe un
evento genérico (tipo, usuario opcional, fecha y hora, detalle).

### Actor (valor del dominio, no se persiste)

Resultado de validar la sesión: `usuarioId` y `rol` leídos del usuario en cada solicitud.
Incluye un `negocioId` opcional que solo usan los módulos que gestionan negocios; en esta
funcionalidad sirve para probar la regla de pertenencia en `PoliticaAcceso` (FR-010).

## Relaciones

```text
Usuario 1 ───< Sesión
Usuario 1 ───< Evento de seguridad (cuando hay usuario responsable)
Intento de acceso: independiente, clave = correo normalizado
```

## Transiciones y reglas de acceso

- **Rol**: `CLIENTE` por defecto; solo un Administrador lo cambia (FR-014); el cambio se
  aplica en la siguiente solicitud porque el rol se lee del usuario en cada una.
- **Política de acceso** (Dominio): una operación se permite si el actor está autenticado,
  su rol la admite y, cuando corresponde, el recurso le pertenece o está en su alcance
  (FR-008, FR-009). Casos de esta funcionalidad:

| Operación | Rol permitido | Pertenencia |
|-----------|---------------|-------------|
| Registrarse, iniciar sesión | Público (no consultan la política) | — |
| Cerrar sesión | Cualquier rol autenticado | Solo la sesión propia |
| Consultar y modificar perfil | Cualquier rol autenticado | Solo el perfil propio |
| Cambiar el rol de un usuario | `ADMINISTRADOR` | No sobre sí mismo; no sobre el último Administrador |
