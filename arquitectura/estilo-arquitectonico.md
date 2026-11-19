# Estilo arquitectónico

## 1. Estilo seleccionado

El sistema utilizará un **Monolito Modular** como estilo arquitectónico
principal.

La solución estará implementada como una aplicación integrada, pero
organizada internamente mediante módulos con responsabilidades claramente
definidas.

Este estilo se complementará con **Clean Architecture** para organizar las
dependencias internas de los módulos y mantener las reglas de negocio
separadas de los detalles tecnológicos.

---

## 2. Justificación

El Monolito Modular se selecciona porque permite desarrollar inicialmente
el Marketplace como una solución integrada, reduciendo la complejidad de
despliegue y operación.

Al mismo tiempo, la separación por módulos permitirá mantener organizadas
las diferentes responsabilidades del sistema.

Los principales módulos serán:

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

La arquitectura podrá evolucionar posteriormente si algún módulo requiere
mayor independencia o capacidad de escalamiento.

---

## 3. Organización general

La arquitectura tendrá cuatro niveles principales:

```text
                         USUARIOS
                            │
                            ▼
                  ┌──────────────────┐
                  │ PRESENTACIÓN     │
                  │ Web / aplicación │
                  └────────┬─────────┘
                           │
                           ▼
                  ┌──────────────────┐
                  │ API / APLICACIÓN │
                  └────────┬─────────┘
                           │
             ┌─────────────┴─────────────┐
             │      MONOLITO MODULAR     │
             │                           │
             │ Usuarios                  │
             │ Negocios                  │
             │ Catálogo                  │
             │ Inventario                │
             │ Carrito                   │
             │ Pedidos                   │
             │ Pagos                     │
             │ Delivery                  │
             │ Administración            │
             │ Auditoría                 │
             └─────────────┬─────────────┘
                           │
                           ▼
                    PERSISTENCIA
```
