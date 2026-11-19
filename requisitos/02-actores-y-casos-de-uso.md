# 02. Actores y casos de uso

## 2.1 Actores del sistema

El sistema contará inicialmente con cuatro actores principales:

| Actor | Descripción |
|---|---|
| **Cliente** | Usuario que consulta productos, realiza reservas o compras y selecciona la modalidad de recepción. |
| **Negocio/Vendedor** | Responsable de administrar su tienda, productos, inventario y pedidos. |
| **Repartidor** | Responsable de realizar las entregas a domicilio asignadas. |
| **Administrador** | Responsable de supervisar y administrar el funcionamiento general de la plataforma. |

---

## 2.2 Cliente

El cliente utiliza la plataforma principalmente para buscar productos y realizar compras.

### Casos de uso

- Registrarse.
- Iniciar sesión.
- Gestionar su perfil.
- Buscar productos.
- Filtrar productos.
- Consultar información de productos.
- Consultar negocios.
- Consultar ubicación del negocio.
- Agregar productos al carrito.
- Modificar cantidades.
- Eliminar productos del carrito.
- Realizar una reserva.
- Confirmar una compra.
- Seleccionar modalidad de recepción.
- Realizar el pago.
- Consultar el estado del pedido.
- Consultar historial de pedidos.
- Cancelar pedidos cuando corresponda.
- Confirmar la recepción del pedido.

### Flujo principal

```text
Cliente
   │
   ├── Buscar producto
   │       ↓
   ├── Consultar producto
   │       ↓
   ├── Agregar al carrito
   │       ↓
   ├── Confirmar pedido
   │       ↓
   ├── Seleccionar modalidad
   │       │
   │       ├── Recojo en local
   │       └── Delivery
   │
   ├── Realizar pago
   │       ↓
   └── Consultar pedido
```
