# 03. Requisitos funcionales

## 3.1 Introducción

Los requisitos funcionales describen las funciones y comportamientos que
debe proporcionar el sistema para cumplir con los objetivos definidos en
la propuesta.

Los requisitos se organizan según los principales módulos funcionales del
Marketplace.

---

## 3.2 Gestión de usuarios y autenticación

| ID | Requisito funcional |
|---|---|
| RF-01 | El sistema debe permitir registrar nuevos usuarios. |
| RF-02 | El sistema debe permitir iniciar y cerrar sesión. |
| RF-03 | El sistema debe permitir gestionar la información básica del perfil del usuario. |
| RF-04 | El sistema debe permitir asignar roles según el tipo de usuario. |
| RF-05 | El sistema debe controlar el acceso a las funcionalidades según el rol asignado. |

Los roles iniciales serán:

- Cliente.
- Negocio/Vendedor.
- Repartidor.
- Administrador.

---

## 3.3 Gestión de negocios

| ID | Requisito funcional |
|---|---|
| RF-06 | El sistema debe permitir registrar un negocio. |
| RF-07 | El sistema debe permitir actualizar la información del negocio. |
| RF-08 | El sistema debe permitir registrar la ubicación del negocio. |
| RF-09 | El sistema debe permitir activar o desactivar temporalmente un negocio. |
| RF-10 | El sistema debe permitir consultar la información pública de un negocio. |

La información del negocio podrá incluir:

- Nombre.
- Descripción.
- Categoría.
- Ubicación.
- Horario de atención.
- Información de contacto.
- Estado del negocio.

---

## 3.4 Gestión de productos

| ID | Requisito funcional |
|---|---|
| RF-11 | El sistema debe permitir al negocio registrar productos. |
| RF-12 | El sistema debe permitir actualizar la información de un producto. |
| RF-13 | El sistema debe permitir activar o desactivar productos. |
| RF-14 | El sistema debe permitir establecer el precio de un producto. |
| RF-15 | El sistema debe permitir asociar productos con categorías. |
| RF-16 | El sistema debe permitir registrar información descriptiva del producto. |
| RF-17 | El sistema debe permitir publicar productos en el catálogo del negocio. |

---

## 3.5 Catálogo y búsqueda

| ID | Requisito funcional |
|---|---|
| RF-18 | El sistema debe permitir consultar los catálogos de los negocios. |
| RF-19 | El sistema debe permitir buscar productos. |
| RF-20 | El sistema debe permitir filtrar productos por categoría. |
| RF-21 | El sistema debe permitir consultar el detalle de un producto. |
| RF-22 | El sistema debe mostrar la disponibilidad del producto según su inventario. |
| RF-23 | El sistema debe permitir consultar el negocio que ofrece un producto. |

---

## 3.6 Gestión de inventario

El inventario constituye uno de los componentes principales del sistema,
debido a que debe mantenerse consistente con las operaciones de compra.

| ID | Requisito funcional |
|---|---|
| RF-24 | El sistema debe permitir al negocio consultar el stock de sus productos. |
| RF-25 | El sistema debe permitir registrar existencias de productos. |
| RF-26 | El sistema debe permitir actualizar las cantidades disponibles. |
| RF-27 | El sistema debe registrar los movimientos que afecten al inventario. |
| RF-28 | El sistema debe actualizar el inventario cuando se confirme una compra. |
| RF-29 | El sistema debe impedir confirmar una compra cuando no exista stock suficiente. |
| RF-30 | El sistema debe mantener la consistencia del inventario ante operaciones simultáneas. |

### Control de sobreventa

El sistema deberá controlar situaciones en las que varios clientes intenten
comprar simultáneamente las últimas unidades disponibles.

```text
                 STOCK DISPONIBLE
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
          Cliente A           Cliente B
          solicita 2          solicita 2
              │                   │
              └─────────┬─────────┘
                        ▼
                CONTROL DE STOCK
                        │
                 ┌──────┴──────┐
                 ▼             ▼
             Disponible     No disponible
                 │
                 ▼
          Confirmar compra