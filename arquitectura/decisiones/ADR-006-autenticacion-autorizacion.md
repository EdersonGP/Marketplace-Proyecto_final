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