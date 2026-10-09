# ADR-001: Monolito Modular

## Estado

Aceptada

## Contexto

El sistema de comercio electrónico multivendedor debe integrar diferentes
funcionalidades relacionadas con la gestión de usuarios, negocios,
productos, catálogo, inventario, carrito, pedidos, pagos, delivery,
administración y auditoría.

Estas funcionalidades tienen responsabilidades diferentes, pero necesitan
interactuar entre sí para completar el proceso de compra.

El proyecto será desarrollado de manera progresiva, por lo que se requiere
una arquitectura que permita comenzar con una solución controlable y que
pueda evolucionar conforme aumente la cantidad de usuarios, negocios,
productos y pedidos.

---

## Problema

Se necesita definir una estructura arquitectónica que permita separar las
responsabilidades del Marketplace sin introducir inicialmente la
complejidad de una arquitectura distribuida.

La solución debe facilitar el desarrollo, mantenimiento y evolución del
sistema, además de permitir controlar operaciones que requieren
consistencia, especialmente las relacionadas con inventario y pedidos.

---

## Decisión

Se utilizará un **Monolito Modular** como estilo arquitectónico principal
del sistema.

El Marketplace será desarrollado como una aplicación integrada, pero
internamente estará dividido en módulos con responsabilidades claramente
definidas.

Los módulos principales serán:

- Usuarios y autenticación.
- Negocios.
- Productos y catálogo.
- Inventario.
- Carrito.
- Pedidos.
- Pagos.
- Recojo.
- Delivery.
- Notificaciones.
- Administración.
- Auditoría.

Cada módulo deberá mantener responsabilidades específicas y evitar
dependencias innecesarias con otros módulos.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-01 — Escalabilidad**
- **DA-05 — Consistencia del inventario**
- **DA-06 — Mantenibilidad**

También contribuye indirectamente a:

- DA-02 — Rendimiento.
- DA-04 — Disponibilidad.
- DA-07 — Trazabilidad.

---

## Justificación

El Monolito Modular permite comenzar el desarrollo con una solución
relativamente sencilla de desplegar y mantener, manteniendo al mismo
tiempo una separación clara entre las principales funcionalidades del
Marketplace.

La organización modular permite que las responsabilidades de usuarios,
negocios, catálogo, inventario, pedidos, pagos y delivery se mantengan
separadas.

Además, al encontrarse inicialmente dentro de una misma aplicación, las
operaciones que requieren coordinación y consistencia, como la actualización
del inventario y la creación de pedidos, pueden gestionarse de manera
centralizada.

Esta decisión también permite que el sistema evolucione progresivamente
sin asumir desde el inicio la complejidad operacional de una arquitectura
distribuida.

---

## Estructura modular propuesta

```text
                         MARKETPLACE
                              │
                ┌─────────────┴─────────────┐
                │      MONOLITO MODULAR     │
                │                           │
                │  Usuarios                 │
                │  Negocios                 │
                │  Productos / Catálogo     │
                │  Inventario               │
                │  Carrito                  │
                │  Pedidos                 │
                │  Pagos                   │
                │  Recojo                  │
                │  Delivery                │
                │  Notificaciones          │
                │  Administración          │
                │  Auditoría               │
                └───────────────────────────┘
                              │
                              ▼
                         Persistencia
```

---

## Relación con Clean Architecture

El Monolito Modular define la organización general de la aplicación en
módulos funcionales.

Dentro de cada módulo se aplicará el enfoque de Clean Architecture para
separar las responsabilidades de presentación, aplicación, dominio e
infraestructura.

De esta manera, el Monolito Modular establece la estructura horizontal
por funcionalidades, mientras que Clean Architecture establece la
organización interna y la dirección de dependencias.

Conceptualmente:

```text
                 MONOLITO MODULAR
                        │
        ┌───────────────┼────────────────┐
        │               │                │
     Usuarios        Pedidos         Inventario
        │               │                │
        ▼               ▼                ▼
   Clean Arch.     Clean Arch.      Clean Arch.
        │               │                │
   ┌────┴─────┐    ┌────┴─────┐     ┌────┴─────┐
   │Present.  │    │Present.  │     │Present.  │
   │Aplicación│    │Aplicación│     │Aplicación│
   │Dominio   │    │Dominio   │     │Dominio   │
   │Infraest. │    │Infraest. │     │Infraest. │
   └──────────┘    └──────────┘     └──────────┘
```

La organización interna de cada módulo y la dirección de dependencias
entre sus capas se detallan en ADR-002.
