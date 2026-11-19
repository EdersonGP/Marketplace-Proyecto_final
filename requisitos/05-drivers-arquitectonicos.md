# 05. Drivers arquitectónicos

## 5.1 Introducción

Los drivers arquitectónicos son aquellos requisitos, atributos de calidad
y restricciones que tienen una influencia significativa sobre las decisiones
de arquitectura del sistema.

Para el Sistema de Comercio Electrónico Multivendedor se han identificado
ocho drivers arquitectónicos relacionados principalmente con la
escalabilidad, rendimiento, seguridad, disponibilidad, consistencia,
mantenibilidad, trazabilidad y usabilidad.

Estos drivers servirán como base para justificar las decisiones
arquitectónicas registradas posteriormente mediante ADR.

---

## 5.2 Drivers arquitectónicos identificados

| ID | Driver arquitectónico | Origen | Prioridad |
|---|---|---|---|
| DA-01 | El sistema debe soportar el crecimiento progresivo de usuarios, negocios, productos y pedidos. | AC-02 Escalabilidad | Alta |
| DA-02 | El sistema debe mantener tiempos de respuesta adecuados ante múltiples usuarios concurrentes. | AC-01 Rendimiento | Alta |
| DA-03 | El sistema debe proteger los datos y controlar el acceso según los roles definidos. | AC-04 Seguridad | Muy alta |
| DA-04 | El sistema debe mantener su disponibilidad y permitir la recuperación ante fallos. | AC-03 Disponibilidad | Alta |
| DA-05 | El sistema debe mantener la consistencia del inventario y evitar situaciones de sobreventa. | AC-05 Consistencia | Muy alta |
| DA-06 | El sistema debe permitir modificar y ampliar funcionalidades sin afectar innecesariamente otros módulos. | AC-06 Mantenibilidad | Muy alta |
| DA-07 | El sistema debe registrar operaciones relevantes para permitir su seguimiento y auditoría. | AC-07 Trazabilidad | Alta |
| DA-08 | El sistema debe facilitar la interacción de clientes, negocios y demás usuarios con la plataforma. | AC-08 Usabilidad | Alta |

---

## 5.3 DA-01 — Escalabilidad

### Descripción

El Marketplace debe poder crecer progresivamente conforme aumente la
cantidad de clientes, negocios, productos, pedidos y operaciones.

### Influencia arquitectónica

Este driver influye en la forma en que se organizarán los módulos, se
desplegará la aplicación y se gestionarán los recursos del sistema.

La arquitectura debe permitir aumentar progresivamente la capacidad del
sistema sin requerir un rediseño completo de la solución.

### Posibles decisiones relacionadas

- Organización modular.
- Estrategia de despliegue.
- Estrategia de almacenamiento.
- Uso de caché.
- Procesamiento asíncrono.
- Escalamiento futuro de infraestructura.

---

## 5.4 DA-02 — Rendimiento

### Descripción

El sistema debe mantener tiempos de respuesta adecuados cuando varios
usuarios consulten productos, catálogos, inventarios y pedidos de manera
simultánea.

### Influencia arquitectónica

Este driver puede afectar las decisiones relacionadas con:

- Consultas a la base de datos.
- Comunicación entre componentes.
- Caché.
- Procesamiento de operaciones.
- Índices y estrategias de acceso a datos.

Las operaciones frecuentes como búsqueda de productos, consulta de
catálogos y consulta de pedidos deberán ser consideradas especialmente.

---

## 5.5 DA-03 — Seguridad

### Descripción

El sistema debe proteger la información de clientes, negocios,
productos, pedidos y operaciones de la plataforma.

Además, cada actor debe acceder únicamente a las funcionalidades y datos
que le correspondan.

### Influencia arquitectónica

Este driver condiciona decisiones relacionadas con:

- Autenticación.
- Autorización.
- Gestión de roles.
- Control de acceso.
- Protección de comunicaciones.
- Protección de información sensible.

Por ejemplo, un negocio no debe poder modificar el inventario o los
productos pertenecientes a otro negocio.

---

## 5.6 DA-04 — Disponibilidad

### Descripción

La plataforma debe mantenerse disponible para permitir que los clientes
consulten productos y realicen operaciones, mientras los negocios
gestionan sus productos, inventarios y pedidos.

### Influencia arquitectónica

Este driver puede influir en:

- Manejo de errores.
- Copias de seguridad.
- Recuperación ante fallos.
- Monitoreo.
- Estrategias de despliegue.
- Gestión de servicios críticos.

La arquitectura deberá minimizar el impacto de fallos sobre las
funcionalidades que puedan continuar operativas.

---

## 5.7 DA-05 — Consistencia del inventario

### Descripción

El sistema debe mantener consistente el stock disponible cuando varios
clientes intenten comprar simultáneamente un mismo producto.

Este constituye uno de los principales drivers arquitectónicos del
Marketplace.

### Problema

Por ejemplo:

```text
Producto X
Stock disponible = 2

Cliente A → solicita 2 unidades
Cliente B → solicita 2 unidades

             ↓

      CONTROL DE CONCURRENCIA

             ↓

El sistema debe impedir que ambas
operaciones sean confirmadas si
el stock disponible no lo permite.
```
