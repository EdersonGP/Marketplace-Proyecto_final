# 01. Descripción y alcance del sistema

## 1. Nombre del sistema

**Sistema de Comercio Electrónico Multivendedor para la Gestión Integral de Productos, Pedidos, Pagos e Inventario**

### Nombre corto

**Marketplace Multivendedor**

---

## 2. Descripción general

El sistema será una plataforma de comercio electrónico multivendedor
que permitirá a diferentes tipos de negocios crear y administrar su
presencia comercial dentro de una plataforma común.

Cada negocio podrá registrar sus productos, publicar su catálogo,
administrar sus precios y controlar su inventario.

Los clientes podrán consultar los productos disponibles, buscar
negocios, seleccionar productos, realizar reservas o compras y elegir
la modalidad de recepción del pedido.

La plataforma contemplará dos modalidades principales de recepción:

- Recojo en el local.
- Entrega a domicilio mediante delivery.

De esta manera, el sistema busca integrar en una misma plataforma la
gestión de productos, inventario, pedidos, pagos y entrega.

---

## 3. Problemática

Actualmente, muchos negocios gestionan la publicación de sus productos,
la disponibilidad, los pedidos y el inventario mediante herramientas
separadas o procesos manuales.

Esta situación puede generar diferencias entre el stock disponible y
el stock real, dificultades para gestionar pedidos y poca información
para el cliente sobre la disponibilidad de los productos y las
modalidades de entrega.

Por otro lado, los clientes pueden tener que buscar productos y
negocios mediante diferentes medios, sin disponer de una plataforma
centralizada que permita consultar productos, realizar una compra y
seleccionar la modalidad de recepción.

### Problema central

> La falta de una plataforma integrada que permita a diferentes
> negocios gestionar sus productos e inventario y, al mismo tiempo,
> facilite a los clientes la búsqueda, reserva, compra y recepción
> de productos.

---

## 4. Propuesta de solución

Se propone desarrollar un marketplace multivendedor que centralice la
interacción entre negocios y clientes.

La plataforma permitirá que cada negocio:

1. Registre su información comercial.
2. Registre y publique sus productos.
3. Administre precios.
4. Controle su inventario.
5. Reciba y gestione pedidos.
6. Prepare pedidos para recojo o delivery.

Por su parte, el cliente podrá:

1. Buscar negocios y productos.
2. Consultar catálogos.
3. Seleccionar productos.
4. Gestionar su carrito.
5. Realizar reservas o compras.
6. Realizar el pago correspondiente.
7. Seleccionar recojo en local o delivery.
8. Consultar el estado de su pedido.

---

## 5. Objetivo general

Desarrollar una plataforma de comercio electrónico multivendedor que
permita a diferentes negocios gestionar sus productos, catálogos,
inventarios y pedidos, facilitando a los clientes la búsqueda, reserva
o compra de productos y su recepción mediante recojo en local o
delivery.

---

## 6. Objetivos específicos

- Permitir el registro y administración de diferentes negocios.
- Permitir a los negocios registrar y publicar sus productos.
- Permitir la gestión y consulta del inventario.
- Facilitar la búsqueda y consulta de productos.
- Implementar un carrito de compras.
- Gestionar pedidos y sus estados.
- Incorporar el procesamiento de pagos.
- Permitir seleccionar recojo en local o delivery.
- Gestionar las entregas mediante repartidores.
- Proporcionar trazabilidad sobre las operaciones principales.

---

## 7. Actores principales

| Actor | Descripción |
|---|---|
| Cliente | Busca, reserva o compra productos mediante la plataforma. |
| Negocio/Vendedor | Gestiona su tienda, productos, inventario y pedidos. |
| Repartidor | Realiza las entregas a domicilio asignadas. |
| Administrador | Supervisa y administra el funcionamiento de la plataforma. |

---

## 8. Alcance

### Incluido

- Gestión de usuarios.
- Gestión de negocios.
- Gestión de productos.
- Catálogo.
- Inventario.
- Carrito.
- Pedidos.
- Pagos.
- Recojo en local.
- Delivery.
- Notificaciones.
- Administración.
- Auditoría.

### Fuera del alcance inicial

- Sistema contable completo.
- Facturación electrónica avanzada.
- Integración con múltiples empresas de transporte.
- Sistema avanzado de recomendaciones mediante inteligencia artificial.
- Programa de fidelización.
- Expansión internacional.
- Aplicaciones móviles nativas independientes para cada actor.

---

## 9. Flujo general

```text
NEGOCIO
   │
   ├── Registra productos
   ├── Define precios
   └── Gestiona inventario
            │
            ▼
         CATÁLOGO
            │
            ▼
          CLIENTE
            │
       Selecciona productos
            │
            ▼
          CARRITO
            │
            ▼
          PEDIDO
            │
            ▼
           PAGO
            │
       ┌────┴────┐
       ▼         ▼
    RECOJO     DELIVERY
     LOCAL        │
                  ▼
             REPARTIDOR
                  │
                  ▼
               ENTREGA
```
