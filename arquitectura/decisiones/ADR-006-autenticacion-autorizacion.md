# ADR-006: Autenticación y autorización por roles

## Estado

Aceptada

## Contexto

El Marketplace tendrá diferentes tipos de usuarios con responsabilidades
y permisos distintos.

Los principales roles serán:

- Cliente.
- Negocio/Vendedor.
- Repartidor.
- Administrador.

Cada actor deberá acceder únicamente a las funcionalidades que
correspondan a sus responsabilidades.

Además, debido al carácter multivendedor de la plataforma, los datos de
un negocio deben mantenerse separados de los datos de otros negocios.

Por ejemplo, un negocio debe poder gestionar sus propios productos e
inventario, pero no modificar los productos o inventario pertenecientes
a otro negocio.

---

## Problema

Se necesita establecer un mecanismo que permita:

1. Verificar la identidad de los usuarios.
2. Determinar el rol del usuario.
3. Controlar las funcionalidades disponibles según el rol.
4. Restringir el acceso a recursos pertenecientes a otros negocios.
5. Proteger las operaciones sensibles de la plataforma.

Una autenticación sin autorización no sería suficiente.

Por ejemplo:

```text
Usuario autenticado
        │
        ▼
¿Tiene permiso?
        │
   ┌────┴────┐
   ▼         ▼
  SÍ         NO
   │         │
   ▼         ▼
Permitir    Rechazar
```

Un usuario correctamente identificado no debe poder ejecutar cualquier
operación: cada solicitud debe evaluarse según su rol y según los recursos
a los que pertenece.

---

## Decisión

Se implementará un mecanismo de **autenticación** para verificar la
identidad de los usuarios y un mecanismo de **autorización basado en
roles** para controlar las operaciones que cada usuario puede ejecutar.

La decisión establece lo siguiente:

- Todo acceso a funcionalidades protegidas requerirá un usuario
  autenticado.
- Cada usuario tendrá un rol asociado: Cliente, Negocio/Vendedor,
  Repartidor o Administrador.
- Las operaciones del sistema estarán permitidas únicamente a los roles
  que correspondan a su responsabilidad.
- Además del rol, la autorización verificará la pertenencia del recurso:
  un negocio solo podrá operar sobre sus propios productos, inventario y
  pedidos.
- Las operaciones sensibles se protegerán con controles de autorización
  explícitos.
- Toda solicitud que no cumpla las condiciones será rechazada.

La decisión es conceptual y no depende de una tecnología específica de
autenticación.

Conceptualmente:

```text
Solicitud
    │
    ▼
¿Usuario autenticado?
    │
    ├── No ──► Rechazar
    ▼
¿Su rol permite la operación?
    │
    ├── No ──► Rechazar
    ▼
¿El recurso le pertenece
o está dentro de su alcance?
    │
    ├── No ──► Rechazar
    ▼
Ejecutar la operación
```

---

## Roles y alcance

| Rol | Alcance general |
| --- | --- |
| Cliente | Consultar productos, gestionar su carrito y sus pedidos, y realizar pagos. |
| Negocio/Vendedor | Gestionar los productos, el inventario y los pedidos de su propio negocio. |
| Repartidor | Gestionar las entregas que le correspondan. |
| Administrador | Administrar la plataforma y supervisar su operación. |

El detalle de los permisos de cada rol se definirá durante la
implementación, manteniendo el principio de que cada actor accede
únicamente a lo que corresponde a sus responsabilidades.

---

## Reglas complementarias

Las siguientes reglas concretan la decisión conceptual sin modificarla
(clarificaciones de `specs/001-usuarios-autenticacion-roles/`):

- **Rol inicial:** todo usuario que se registra por cuenta propia recibe el rol
  Cliente. Los roles Negocio/Vendedor, Repartidor y Administrador solo los
  asigna o modifica un Administrador.
- **Administradores:** un Administrador no puede cambiar su propio rol y
  siempre debe existir al menos un Administrador. El primer Administrador se
  crea mediante un mecanismo inicial controlado, no por el registro público.
- **Sesión:** vence tras un periodo de inactividad y se renueva con el uso.
- **Intentos fallidos:** tras varios intentos consecutivos fallidos de inicio de
  sesión se bloquea temporalmente el acceso de forma automática, sin revelar si
  el usuario existe.
- **Identificador de acceso:** el correo electrónico, único por usuario.
- **Negocios:** un usuario con rol Negocio/Vendedor puede registrar como máximo un negocio y solo el responsable puede actualizarlo, registrar su ubicación o cambiar su estado; cualquier usuario autenticado puede consultar su información pública. La política de acceso resuelve estas operaciones y la pertenencia al negocio propio (RNF-13); el módulo Negocios es el dueño de la asociación usuario–negocio (`specs/002-gestion-negocios/`).

- **Productos:** solo un usuario con rol Negocio/Vendedor que tenga negocio registra productos, y solo el responsable de un negocio los consulta, actualiza, activa o desactiva y publica o despublica. El negocio del producto se toma de la sesión, nunca de la entrada. La política resuelve rol y pertenencia (RNF-13) y un producto ajeno o inexistente se rechaza igual, sin revelar si existe; Productos obtiene el negocio del actor por el contrato público de Negocios (`specs/003-gestion-productos/`).

El mecanismo técnico (sesión en servidor con identificador opaco y argon2id) se
registra en ADR-009, que no altera esta decisión.

---

## Relación con Clean Architecture

Esta decisión se aplica siguiendo la organización definida en ADR-002:

- La **presentación** exige que la solicitud provenga de un usuario
  autenticado antes de invocar un caso de uso.
- La **aplicación** verifica en cada caso de uso que el rol y la
  pertenencia del recurso permitan la operación.
- El **dominio** contiene las reglas que definen qué roles y relaciones
  de pertenencia son válidos.
- La **infraestructura** implementa los mecanismos técnicos de
  autenticación y de almacenamiento de las credenciales.
- El dominio no depende de un mecanismo técnico de autenticación.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-03 — Seguridad**

También contribuye a:

- DA-06 — Mantenibilidad, al centralizar las reglas de acceso y aislar el
  mecanismo técnico de autenticación.
- DA-07 — Trazabilidad, al permitir identificar qué usuario ejecutó cada
  operación.

---

## Justificación

El Marketplace reúne a actores con responsabilidades distintas y a varios
negocios que comparten la misma plataforma. Sin un control de acceso
adecuado, un usuario podría ejecutar operaciones que no le corresponden o
afectar los datos de otro negocio.

La autenticación por sí sola solo confirma quién es el usuario; la
autorización por roles determina qué puede hacer. Verificar además la
pertenencia del recurso es necesario por el carácter multivendedor de la
plataforma.

Realizar estas verificaciones en la capa de aplicación, y no solo en la
interfaz, garantiza que se apliquen sin importar cómo se invoque la
operación.

---

## Consecuencias

### Consecuencias positivas

- Controla el acceso según las responsabilidades de cada rol.
- Mantiene separados los datos de cada negocio.
- Protege las operaciones sensibles.
- Facilita identificar al usuario que ejecuta cada operación.
- Permite cambiar el mecanismo técnico de autenticación sin afectar el
  dominio.

### Consecuencias negativas

- Cada caso de uso requiere verificaciones adicionales.
- Requiere definir y mantener los permisos de cada rol.
- Una configuración incorrecta puede permitir accesos indebidos o
  bloquear operaciones legítimas.
- Aumenta la complejidad de las pruebas.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** el módulo de Usuarios y autenticación
  da soporte a los demás módulos, que aplican el control de acceso en sus
  operaciones.
- **ADR-002 — Clean Architecture:** define la ubicación de cada
  responsabilidad de seguridad en las capas.
- **ADR-003 — Consistencia del inventario:** un negocio solo puede
  modificar su propio inventario.
- **ADR-004 — Integración de pagos:** las operaciones de pago requieren un
  usuario autenticado y autorizado.

---

## Trazabilidad

```text
DA-03
  ↓
ADR-006
  ↓
Módulo Usuarios y autenticación
  ↓
Verificación de identidad, rol y pertenencia en los casos de uso
  ↓
Mecanismo de autenticación y almacenamiento de credenciales
```
