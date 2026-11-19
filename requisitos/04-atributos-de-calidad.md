# 04. Atributos de calidad y requisitos no funcionales

## 4.1 Introducción

Los atributos de calidad describen las características que debe cumplir
el sistema para proporcionar un funcionamiento adecuado y sostenible.

Para el Marketplace se consideran los siguientes atributos principales:

- Rendimiento.
- Escalabilidad.
- Disponibilidad.
- Seguridad.
- Consistencia.
- Mantenibilidad.
- Trazabilidad.
- Usabilidad.

Estos atributos tendrán influencia directa sobre las decisiones
arquitectónicas posteriores.

---

## 4.2 Rendimiento

El sistema debe proporcionar tiempos de respuesta adecuados para las
operaciones frecuentes realizadas por clientes, negocios y demás
usuarios.

### RNF-01

El sistema debe responder las operaciones habituales de consulta de
productos y catálogos en tiempos adecuados bajo condiciones normales de
operación.

### RNF-02

El sistema debe mantener tiempos de respuesta aceptables cuando exista
concurrencia de múltiples usuarios.

### RNF-03

Las operaciones críticas de compra, actualización de inventario y
consulta de pedidos deben procesarse de manera eficiente.

### Influencia arquitectónica

Este atributo puede influir en:

- Estrategias de caché.
- Optimización de consultas.
- Índices de base de datos.
- Procesamiento de operaciones.
- Comunicación entre componentes.

---

## 4.3 Escalabilidad

El sistema debe poder crecer progresivamente conforme aumente la cantidad
de usuarios, negocios, productos y pedidos.

### RNF-04

La arquitectura debe permitir incrementar progresivamente la capacidad
del sistema sin requerir una modificación completa de su estructura.

### RNF-05

El sistema debe permitir incorporar nuevos negocios y productos sin
afectar el funcionamiento de los negocios existentes.

### RNF-06

La solución debe permitir evolucionar hacia una infraestructura de mayor
capacidad cuando aumente la demanda.

### Influencia arquitectónica

Este atributo puede influir en:

- Organización modular.
- Estrategia de despliegue.
- Base de datos.
- Caché.
- Procesamiento asíncrono.
- Escalamiento de infraestructura.

---

## 4.4 Disponibilidad

El sistema debe mantenerse disponible para que clientes y negocios puedan
utilizar las funcionalidades principales de la plataforma.

### RNF-07

El sistema debe permanecer disponible durante el horario de operación
definido para la plataforma.

### RNF-08

Ante una falla de un componente no crítico, el sistema debe minimizar
el impacto sobre las funcionalidades que continúen operativas.

### RNF-09

El sistema debe contar con mecanismos de recuperación ante fallos que
afecten información o servicios críticos.

### Influencia arquitectónica

Este atributo puede influir en:

- Manejo de errores.
- Copias de seguridad.
- Recuperación ante fallos.
- Monitoreo.
- Disponibilidad de servicios.

---

## 4.5 Seguridad

El sistema debe proteger la información de los usuarios, negocios,
productos, pedidos y operaciones de la plataforma.

### RNF-10

El sistema debe autenticar a los usuarios antes de permitir el acceso
a funcionalidades restringidas.

### RNF-11

El sistema debe controlar el acceso a las funcionalidades según el rol
asignado al usuario.

### RNF-12

El sistema debe proteger las comunicaciones entre los usuarios y los
servicios de la plataforma.

### RNF-13

El sistema no debe permitir que un negocio acceda o modifique
información perteneciente a otro negocio sin autorización.

### RNF-14

El sistema debe proteger la información sensible relacionada con las
operaciones de compra y pago.

### Influencia arquitectónica

Este atributo puede influir en:

- Autenticación.
- Autorización.
- Gestión de roles.
- Control de acceso.
- Protección de comunicaciones.
- Gestión de información sensible.

---

## 4.6 Consistencia del inventario

La consistencia del inventario constituye uno de los atributos de mayor
importancia para el sistema.

El inventario debe mantenerse sincronizado con las operaciones de compra
y evitar situaciones de sobreventa.

### RNF-15

El sistema debe mantener consistente la cantidad disponible de productos
cuando se realicen operaciones simultáneas.

### RNF-16

El sistema debe impedir que se confirme una compra cuando la cantidad
solicitada sea superior al stock disponible.

### RNF-17

Las operaciones que modifiquen el inventario deben ejecutarse de forma
controlada para evitar inconsistencias.

### RNF-18

El sistema debe mantener la relación entre los movimientos de inventario
y las operaciones que los originaron.

### Ejemplo

```text
Stock disponible = 5

Cliente A → solicita 4
Cliente B → solicita 3

             ↓

      CONTROL DE CONCURRENCIA

             ↓

   El sistema debe impedir
       la sobreventa
```
