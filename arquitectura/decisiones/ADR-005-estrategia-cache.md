# ADR-005: Estrategia de caché

## Estado

Aceptada

## Contexto

El Marketplace permitirá que múltiples clientes consulten productos,
catálogos, negocios y otra información que puede ser solicitada
frecuentemente.

Algunas de estas consultas pueden generar una carga considerable sobre
la aplicación y la base de datos cuando aumente la cantidad de usuarios.

Sin embargo, no toda la información del sistema puede almacenarse en
caché durante largos periodos.

En particular, la información relacionada con el inventario debe
mantenerse consistente para evitar mostrar o utilizar cantidades de stock
incorrectas durante una compra.

---

## Problema

Se necesita mejorar el rendimiento de las consultas frecuentes sin
comprometer la consistencia de la información crítica del Marketplace.

Por ejemplo:

```text
Catálogo
   ↓
Puede consultarse frecuentemente
   ↓
Caché puede ayudar al rendimiento