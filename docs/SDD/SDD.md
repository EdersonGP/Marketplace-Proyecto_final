# Software Design Description (SDD)

## Sistema de Comercio Electrónico Multivendedor para la Gestión Integral de Productos, Pedidos, Pagos e Inventario
---

## 1. Introducción

### 1.1. Propósito

El presente Software Design Description (SDD) tiene como propósito
documentar la arquitectura propuesta para el **Sistema de Comercio
Electrónico Multivendedor para la Gestión Integral de Productos,
Pedidos, Pagos e Inventario**.

El documento describe las principales decisiones arquitectónicas,
estructuras, componentes, relaciones y mecanismos considerados para
construir el Marketplace Multivendedor.

El SDD servirá como documento de referencia para mantener la
trazabilidad entre los requisitos del sistema, los atributos de calidad,
los drivers arquitectónicos, las decisiones arquitectónicas y el diseño
de la solución.

---

### 1.2. Alcance

El sistema será una plataforma de comercio electrónico multivendedor
que permitirá a diferentes tipos de negocios crear y administrar su
presencia comercial dentro de una plataforma común.

El alcance contempla las siguientes funcionalidades principales:

- Gestión de usuarios.
- Gestión de negocios.
- Gestión de productos.
- Publicación y consulta de catálogos.
- Gestión y consulta del inventario.
- Gestión del carrito.
- Gestión de pedidos.
- Procesamiento de pagos.
- Recojo de pedidos en el local.
- Entrega a domicilio mediante delivery.
- Gestión de repartidores.
- Notificaciones.
- Administración de la plataforma.
- Auditoría y trazabilidad de las operaciones principales.

El sistema permitirá que los clientes busquen negocios y productos,
consulten catálogos, seleccionen productos, gestionen su carrito,
realicen reservas o compras, efectúen el pago correspondiente y
seleccionen la modalidad de recepción del pedido.

Los negocios podrán registrar su información comercial, registrar y
publicar productos, administrar precios, controlar su inventario y
gestionar los pedidos recibidos.

Quedan fuera del alcance inicial:

- Sistema contable completo.
- Facturación electrónica avanzada.
- Integración con múltiples empresas de transporte.
- Sistema avanzado de recomendaciones mediante inteligencia artificial.
- Programa de fidelización.
- Expansión internacional.
- Aplicaciones móviles nativas independientes para cada actor.

---

### 1.3. Descripción general del sistema

El Marketplace Multivendedor centralizará la interacción entre diferentes
negocios y sus clientes.

Cada negocio podrá administrar sus productos, precios, catálogo e
inventario dentro de la plataforma. Los productos publicados estarán
disponibles para consulta por parte de los clientes.

El cliente podrá buscar negocios y productos, consultar los catálogos,
seleccionar productos y gestionarlos mediante un carrito de compras.

Posteriormente podrá realizar una reserva o compra y efectuar el pago
correspondiente. Para la recepción del pedido podrá seleccionar entre
dos modalidades:

- Recojo en el local.
- Entrega a domicilio mediante delivery.

Cuando se seleccione delivery, la entrega será gestionada mediante un
repartidor asignado.

El flujo general del sistema es:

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
---
### 1.4. Referencias arquitectónicas

El presente SDD se construye a partir de los documentos de requisitos,
atributos de calidad, drivers arquitectónicos, decisiones y modelos
arquitectónicos desarrollados para el proyecto.

#### Documentación de la propuesta

- `docs/propuesta/01-descripcion-y-alcance.md`

Este documento establece la descripción general, problemática, objetivos,
actores, alcance y funcionalidades principales del Marketplace.

#### Requisitos

- `requisitos/02-actores-y-casos-de-uso.md`
- `requisitos/03-requisitos-funcionales.md`
- `requisitos/04-atributos-de-calidad.md`
- `requisitos/05-drivers-arquitectonicos.md`

Estos documentos proporcionan la base funcional y arquitectónica para las
decisiones descritas en este SDD.

#### Decisiones arquitectónicas

- `arquitectura/decisiones/ADR-001-monolito-modular.md`
- `arquitectura/decisiones/ADR-002-clean-architecture.md`
- `arquitectura/decisiones/ADR-003-consistencia-inventario.md`
- `arquitectura/decisiones/ADR-004-integracion-pagos.md`
- `arquitectura/decisiones/ADR-005-estrategia-cache.md`
- `arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md`
- `arquitectura/decisiones/ADR-007-pedidos-multivendedor.md`
- `arquitectura/decisiones/ADR-008-delivery.md`
- `arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md`

#### Documentación arquitectónica

- `arquitectura/estilo-arquitectonico.md`
- `arquitectura/enfoque/enfoque-arquitectonico.md`
- `arquitectura/diagramas/`
---

## 2. Contexto y alcance del sistema

### 2.1. Problema que resuelve

Actualmente, muchos negocios gestionan la publicación de sus productos,
la disponibilidad, los pedidos y el inventario mediante herramientas
separadas o procesos manuales.

Esta situación puede generar diferencias entre el stock disponible y el
stock real, dificultades para gestionar pedidos y poca información para
el cliente sobre la disponibilidad de los productos y las modalidades de
entrega.

Asimismo, los clientes pueden tener que buscar productos y negocios
mediante diferentes medios, sin disponer de una plataforma centralizada
que permita consultar productos, realizar una reserva o compra y
seleccionar la modalidad de recepción.

El problema central es la falta de una plataforma integrada que permita a
diferentes negocios gestionar sus productos e inventario y, al mismo
tiempo, facilite a los clientes la búsqueda, reserva, compra y recepción
de productos.

---

### 2.2. Objetivos del sistema

#### Objetivo general

Desarrollar una plataforma de comercio electrónico multivendedor que
permita a diferentes negocios gestionar sus productos, catálogos,
inventarios y pedidos, facilitando a los clientes la búsqueda, reserva o
compra de productos y su recepción mediante recojo en local o delivery.

#### Objetivos específicos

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

### 2.3. Actores principales

| Actor | Responsabilidad |
|---|---|
| **Cliente** | Busca, reserva o compra productos mediante la plataforma. |
| **Negocio/Vendedor** | Gestiona su tienda, productos, inventario y pedidos. |
| **Repartidor** | Realiza las entregas a domicilio asignadas. |
| **Administrador** | Supervisa y administra el funcionamiento de la plataforma. |

---

### 2.4. Funcionalidades principales

Las funcionalidades consideradas dentro del alcance del sistema son:

1. Gestión de usuarios.
2. Gestión de negocios.
3. Gestión de productos.
4. Publicación y consulta de catálogos.
5. Gestión y consulta del inventario.
6. Gestión del carrito.
7. Gestión de pedidos.
8. Procesamiento de pagos.
9. Recojo de pedidos en el local.
10. Entrega a domicilio mediante delivery.
11. Gestión de repartidores.
12. Notificaciones.
13. Administración de la plataforma.
14. Auditoría y trazabilidad de las operaciones principales.

El flujo general de operación es:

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
---

## 3. Requisitos arquitectónicamente significativos

Los requisitos arquitectónicamente significativos son aquellos que
tienen una influencia directa sobre la estructura, comportamiento,
comunicación, seguridad, persistencia o evolución de la arquitectura
del sistema.

No todos los requisitos funcionales generan el mismo impacto
arquitectónico. Por ello, en esta sección se identifican aquellos que
requieren decisiones específicas de diseño.

### 3.1. Requisitos funcionales relevantes

| ID | Requisito | Impacto arquitectónico |
|---|---|---|
| RF-04 | El sistema debe permitir asignar roles según el tipo de usuario. | Requiere un mecanismo centralizado de gestión de roles y autorización. |
| RF-05 | El sistema debe controlar el acceso a las funcionalidades según el rol asignado. | Influye en la arquitectura de seguridad y control de acceso. |
| RF-17 | El sistema debe permitir publicar productos en el catálogo del negocio. | Requiere separar la gestión de productos de su exposición en el catálogo. |
| RF-22 | El sistema debe mostrar la disponibilidad del producto según su inventario. | Requiere integración entre catálogo e inventario. |
| RF-27 | El sistema debe registrar los movimientos que afecten al inventario. | Requiere persistencia y trazabilidad de movimientos. |
| RF-28 | El sistema debe actualizar el inventario cuando se confirme una compra. | Requiere coordinación entre pedidos y gestión de inventario. |
| RF-29 | El sistema debe impedir confirmar una compra cuando no exista stock suficiente. | Requiere validación de disponibilidad antes de confirmar una compra. |
| RF-30 | El sistema debe mantener la consistencia del inventario ante operaciones simultáneas. | Requiere mecanismos de control de concurrencia y consistencia transaccional. |

Los requisitos RF-29 y RF-30 tienen especial relevancia arquitectónica,
debido a que el sistema debe evitar la sobreventa cuando varios clientes
intenten adquirir simultáneamente unidades limitadas de un producto.

El control de esta situación requiere que la operación de compra y la
actualización del inventario se coordinen de manera consistente.

### 3.2. Requisitos no funcionales

Los atributos de calidad definidos para el sistema son:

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

#### Rendimiento

Los requisitos RNF-01, RNF-02 y RNF-03 establecen la necesidad de
mantener tiempos de respuesta adecuados para las consultas y para
operaciones críticas como compras, actualización de inventario y
consulta de pedidos.

Este atributo puede influir en:

- Estrategias de caché.
- Optimización de consultas.
- Índices de base de datos.
- Procesamiento de operaciones.
- Comunicación entre componentes.

#### Escalabilidad

Los requisitos RNF-04, RNF-05 y RNF-06 establecen que la arquitectura
debe permitir el crecimiento progresivo de usuarios, negocios,
productos y pedidos sin requerir una modificación completa de la
estructura.

Este atributo influye en:

- Organización modular.
- Estrategia de despliegue.
- Base de datos.
- Caché.
- Procesamiento asíncrono.
- Escalamiento de infraestructura.

#### Disponibilidad

Los requisitos RNF-07, RNF-08 y RNF-09 establecen la necesidad de
mantener disponibles las funcionalidades principales y minimizar el
impacto de fallos de componentes no críticos.

Este atributo influye en:

- Manejo de errores.
- Copias de seguridad.
- Recuperación ante fallos.
- Monitoreo.
- Disponibilidad de servicios.

#### Seguridad

Los requisitos RNF-10, RNF-11, RNF-12, RNF-13 y RNF-14 establecen
mecanismos para autenticar usuarios, controlar el acceso según roles,
proteger las comunicaciones, aislar la información entre negocios y
proteger información sensible relacionada con compras y pagos.

Este atributo influye en:

- Autenticación.
- Autorización.
- Gestión de roles.
- Control de acceso.
- Protección de comunicaciones.
- Gestión de información sensible.

#### Consistencia del inventario

Los requisitos RNF-15, RNF-16, RNF-17 y RNF-18 establecen que el
inventario debe mantenerse consistente ante operaciones simultáneas,
evitando la sobreventa y conservando la relación entre los movimientos
de inventario y las operaciones que los originaron.

Este atributo tiene una influencia crítica sobre la arquitectura porque
requiere mecanismos de control de concurrencia, operaciones controladas
y trazabilidad de los cambios realizados sobre el inventario.

### 3.3. Restricciones

A partir de los requisitos definidos, se consideran como restricciones
arquitectónicas las siguientes:

- El acceso a las funcionalidades debe estar controlado según el rol
  del usuario.
- La información perteneciente a un negocio no debe poder ser
  modificada o consultada por otro negocio sin autorización.
- Las operaciones de compra deben validar la disponibilidad del
  inventario.
- Las actualizaciones del inventario deben mantener consistencia ante
  operaciones simultáneas.
- Los movimientos de inventario deben mantener trazabilidad con las
  operaciones que los originaron.
- La arquitectura debe permitir crecer progresivamente conforme
  aumenten los usuarios, negocios, productos y pedidos.
- La solución debe contemplar mecanismos de recuperación ante fallos
  que afecten información o servicios críticos.
---

## 4. Atributos de calidad

Los atributos de calidad representan características que condicionan el
comportamiento y la evolución de la arquitectura del Marketplace
Multivendedor.

Para este sistema se consideran especialmente relevantes el rendimiento,
la escalabilidad, la disponibilidad, la seguridad, la consistencia, la
mantenibilidad, la trazabilidad y la usabilidad.

### 4.1. Rendimiento

El sistema debe proporcionar tiempos de respuesta adecuados para las
operaciones frecuentes realizadas por clientes, negocios y demás
usuarios.

Los principales escenarios relacionados con este atributo son:

- Consulta de productos y catálogos.
- Búsqueda y filtrado de productos.
- Consulta de disponibilidad.
- Consulta de pedidos.
- Procesamiento de compras.
- Actualización del inventario.

Los requisitos RNF-01, RNF-02 y RNF-03 establecen la necesidad de
mantener tiempos de respuesta adecuados tanto en condiciones normales
como ante concurrencia de múltiples usuarios.

Desde el punto de vista arquitectónico, este atributo influye en:

- Estrategias de caché.
- Optimización de consultas.
- Índices de base de datos.
- Procesamiento de operaciones.
- Comunicación entre componentes.

### 4.2. Escalabilidad

La arquitectura debe permitir que el sistema crezca progresivamente
conforme aumente la cantidad de usuarios, negocios, productos y
pedidos.

Los requisitos RNF-04, RNF-05 y RNF-06 establecen que el crecimiento no
debe requerir una modificación completa de la estructura del sistema.

La arquitectura deberá favorecer:

- Organización modular.
- Separación de responsabilidades.
- Escalamiento progresivo de infraestructura.
- Uso controlado de caché.
- Posible procesamiento asíncrono.
- Evolución futura de determinados módulos.

La estrategia inicial deberá permitir comenzar con una solución
controlada y evolucionar hacia una infraestructura de mayor capacidad
cuando aumente la demanda.

### 4.3. Disponibilidad

El sistema debe mantenerse disponible para permitir que clientes y
negocios utilicen las funcionalidades principales de la plataforma.

Los requisitos RNF-07, RNF-08 y RNF-09 establecen la necesidad de
minimizar el impacto producido por fallos de componentes no críticos y
contar con mecanismos de recuperación.

Este atributo influye en:

- Manejo de errores.
- Recuperación ante fallos.
- Copias de seguridad.
- Monitoreo.
- Disponibilidad de los servicios.
- Aislamiento de componentes cuando corresponda.

La arquitectura deberá evitar que un fallo localizado provoque
innecesariamente la interrupción completa de la plataforma.

### 4.4. Seguridad

La seguridad constituye un atributo fundamental debido a que el sistema
gestiona información de usuarios, negocios, productos, pedidos y
operaciones de compra y pago.

Los requisitos RNF-10 a RNF-14 establecen:

- Autenticación de usuarios.
- Autorización basada en roles.
- Protección de las comunicaciones.
- Aislamiento de información entre negocios.
- Protección de información sensible relacionada con compras y pagos.

La arquitectura deberá contemplar:

- Autenticación.
- Autorización.
- Gestión de roles.
- Control de acceso.
- Protección de comunicaciones.
- Separación de responsabilidades.
- Protección de información sensible.

### 4.5. Consistencia

La consistencia del inventario es uno de los atributos de mayor
importancia para el sistema.

El inventario debe mantenerse sincronizado con las operaciones de
compra y evitar situaciones de sobreventa.

Los requisitos RNF-15, RNF-16, RNF-17 y RNF-18 establecen que:

- La cantidad disponible debe mantenerse consistente ante operaciones
  simultáneas.
- No debe confirmarse una compra superior al stock disponible.
- Las operaciones que modifiquen el inventario deben ejecutarse de
  forma controlada.
- Los movimientos de inventario deben mantener relación con las
  operaciones que los originaron.

Este atributo influirá directamente en el diseño de:

- Operaciones transaccionales.
- Control de concurrencia.
- Persistencia.
- Actualización del inventario.
- Registro de movimientos.
- Confirmación de pedidos.

### 4.6. Mantenibilidad

La arquitectura debe permitir modificar y evolucionar funcionalidades
sin afectar innecesariamente otras partes del sistema.

La mantenibilidad se relaciona directamente con la organización modular
del sistema y con la separación de responsabilidades.

Este atributo influirá en:

- Separación de módulos.
- Bajo acoplamiento.
- Alta cohesión.
- Interfaces bien definidas.
- Separación entre reglas de negocio y tecnologías externas.
- Organización interna de los componentes.

La adopción de un enfoque arquitectónico basado en Clean Architecture
contribuirá a mantener independientes las reglas principales del negocio
respecto de frameworks, infraestructura y mecanismos externos.

### 4.7. Trazabilidad

El sistema debe proporcionar trazabilidad sobre las operaciones
principales, especialmente aquellas relacionadas con inventario,
pedidos y compras.

La trazabilidad permitirá relacionar una operación con los cambios que
produjo dentro del sistema.

Este atributo influirá en:

- Registro de movimientos.
- Auditoría de operaciones.
- Identificación de usuarios responsables.
- Registro de cambios relevantes.
- Relación entre pedidos e inventario.
- Persistencia de información de auditoría.

La trazabilidad resulta especialmente importante para mantener la
relación entre los movimientos de inventario y las operaciones que los
originaron.

### 4.8. Usabilidad

La plataforma debe facilitar la interacción de los diferentes actores
con las funcionalidades correspondientes a sus responsabilidades.

La arquitectura deberá permitir organizar las interfaces de acuerdo con
las necesidades de:

- Clientes.
- Negocios/Vendedores.
- Repartidores.
- Administradores.

La separación entre presentación, aplicación, dominio e infraestructura
permitirá mantener independientes las reglas del negocio respecto de
las interfaces utilizadas por los diferentes actores.

---

## 5. Drivers arquitectónicos

Los drivers arquitectónicos son aquellos requisitos, atributos de calidad
y restricciones que tienen una influencia significativa sobre las
decisiones de arquitectura del sistema.

Para el Sistema de Comercio Electrónico Multivendedor se han identificado
ocho drivers arquitectónicos relacionados principalmente con la
escalabilidad, rendimiento, seguridad, disponibilidad, consistencia,
mantenibilidad, trazabilidad y usabilidad.

Estos drivers sirven como base para justificar las decisiones
arquitectónicas registradas posteriormente mediante ADR.

### 5.1. DA-01 – Escalabilidad

**Descripción:**
El Marketplace debe poder crecer progresivamente conforme aumente la
cantidad de clientes, negocios, productos, pedidos y operaciones.

**Origen:** AC-02 Escalabilidad
**Prioridad:** Alta

**Influencia arquitectónica:**

Este driver influye en la forma en que se organizarán los módulos, se
desplegará la aplicación y se gestionarán los recursos del sistema.

La arquitectura debe permitir aumentar progresivamente la capacidad del
sistema sin requerir un rediseño completo de la solución.

**Decisiones relacionadas:**

- Organización modular.
- Estrategia de despliegue.
- Estrategia de almacenamiento.
- Uso de caché.
- Procesamiento asíncrono.
- Escalamiento futuro de infraestructura.

### 5.2. DA-02 – Rendimiento

**Descripción:**
El sistema debe mantener tiempos de respuesta adecuados cuando varios
usuarios consulten productos, catálogos, inventarios y pedidos de manera
simultánea.

**Origen:** AC-01 Rendimiento
**Prioridad:** Alta

**Influencia arquitectónica:**

Este driver puede afectar las decisiones relacionadas con:

- Consultas a la base de datos.
- Comunicación entre componentes.
- Caché.
- Procesamiento de operaciones.
- Índices y estrategias de acceso a datos.

Las operaciones frecuentes como búsqueda de productos, consulta de
catálogos y consulta de pedidos deberán ser consideradas especialmente.

### 5.3. DA-03 – Seguridad

**Descripción:**
El sistema debe proteger la información de clientes, negocios,
productos, pedidos y operaciones de la plataforma.

Además, cada actor debe acceder únicamente a las funcionalidades y datos
que le correspondan.

**Origen:** AC-04 Seguridad
**Prioridad:** Muy alta

**Influencia arquitectónica:**

Este driver condiciona decisiones relacionadas con:

- Autenticación.
- Autorización.
- Gestión de roles.
- Control de acceso.
- Protección de comunicaciones.
- Protección de información sensible.

Por ejemplo, un negocio no debe poder modificar el inventario o los
productos pertenecientes a otro negocio.

### 5.4. DA-04 – Disponibilidad

**Descripción:**
La plataforma debe mantenerse disponible para permitir que los clientes
consulten productos y realicen operaciones, mientras los negocios
gestionan sus productos, inventarios y pedidos.

**Origen:** AC-03 Disponibilidad
**Prioridad:** Alta

**Influencia arquitectónica:**

Este driver puede influir en:

- Manejo de errores.
- Copias de seguridad.
- Recuperación ante fallos.
- Monitoreo.
- Estrategias de despliegue.
- Gestión de servicios críticos.

La arquitectura deberá minimizar el impacto de fallos sobre las
funcionalidades que puedan continuar operativas.

### 5.5. DA-05 – Consistencia del inventario

**Descripción:**
El sistema debe mantener consistente el stock disponible cuando varios
clientes intenten comprar simultáneamente un mismo producto.

Este constituye uno de los principales drivers arquitectónicos del
Marketplace.

**Origen:** AC-05 Consistencia
**Prioridad:** Muy alta

**Influencia arquitectónica:**

Este driver condiciona especialmente el diseño de las operaciones de
compra, actualización del inventario y control de concurrencia.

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
---

## 6. Decisiones arquitectónicas

Las decisiones arquitectónicas documentan las principales elecciones
realizadas para estructurar el Marketplace Multivendedor y responder a
los drivers arquitectónicos identificados.

Cada decisión se encuentra documentada mediante un Architecture Decision
Record (ADR), donde se establece su contexto, problema, decisión y
justificación.

### 6.1. ADR-001 – Monolito Modular

Se adopta un **Monolito Modular** como estilo arquitectónico principal.

El sistema será desarrollado como una aplicación integrada, pero estará
organizado internamente en módulos con responsabilidades claramente
definidas.

Los principales módulos considerados son:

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

La decisión permite comenzar con una solución controlable y mantener una
separación clara de responsabilidades sin introducir inicialmente la
complejidad operacional de una arquitectura distribuida.

**Drivers relacionados:**

- DA-01 – Escalabilidad.
- DA-05 – Consistencia del inventario.
- DA-06 – Mantenibilidad.
- DA-02 – Rendimiento.
- DA-04 – Disponibilidad.
- DA-07 – Trazabilidad.

**Referencia:** `arquitectura/decisiones/ADR-001-monolito-modular.md`

---

### 6.2. ADR-002 – Clean Architecture

Se adopta **Clean Architecture** como enfoque arquitectónico interno.

La solución se organizará mediante capas con responsabilidades
claramente definidas:

```text
PRESENTACIÓN
      ↓
APLICACIÓN
      ↓
DOMINIO
      ↑
INFRAESTRUCTURA
---

## 7. Estilo arquitectónico

### 7.1. Estilo seleccionado

El sistema utilizará un **Monolito Modular** como estilo arquitectónico
principal.

La solución será implementada como una aplicación integrada, pero estará
organizada internamente mediante módulos con responsabilidades
claramente definidas.

Este estilo se complementará con **Clean Architecture** para organizar
las dependencias internas de los módulos y mantener las reglas de negocio
separadas de los detalles tecnológicos.

Los principales módulos considerados son:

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

### 7.2. Justificación

El Monolito Modular se selecciona porque permite desarrollar
inicialmente el Marketplace como una solución integrada, reduciendo la
complejidad de despliegue y operación.

Al mismo tiempo, la separación por módulos permite mantener organizadas
las diferentes responsabilidades del sistema.

La arquitectura podrá evolucionar posteriormente si algún módulo requiere
mayor independencia o capacidad de escalamiento.

Esta decisión permite comenzar con una estructura controlable y mantener
una organización interna adecuada para una futura evolución de la
plataforma.

### 7.3. Organización global del sistema

La arquitectura se organizará conceptualmente de la siguiente manera:

```text
                         USUARIOS
                            │
                            ▼
                  ┌──────────────────┐
                  │   PRESENTACIÓN   │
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
             │ Recojo                    │
             │ Delivery                  │
             │ Notificaciones            │
             │ Administración            │
             │ Auditoría                 │
             └─────────────┬─────────────┘
                           │
                           ▼
                    PERSISTENCIA
---

## 8. Enfoque arquitectónico

### 8.1. Clean Architecture

El sistema utilizará **Clean Architecture (Arquitectura Limpia)** como
enfoque para organizar internamente los módulos del Marketplace.

Este enfoque busca separar las reglas de negocio de los mecanismos
externos utilizados para presentar información, almacenar datos o
comunicarse con servicios externos.

La finalidad principal es mantener una estructura mantenible y permitir
que el sistema pueda evolucionar sin afectar innecesariamente las reglas
principales del negocio.

La solución se organizará conceptualmente en cuatro capas:

```text
┌──────────────────────────────────────────┐
│              PRESENTACIÓN                │
│ Interfaces / API / Controladores         │
├──────────────────────────────────────────┤
│               APLICACIÓN                 │
│ Casos de uso / Interfaces                │
├──────────────────────────────────────────┤
│                 DOMINIO                  │
│ Entidades / Reglas de negocio            │
├──────────────────────────────────────────┤
│             INFRAESTRUCTURA              │
│ Persistencia / Servicios externos        │
└──────────────────────────────────────────┘
---

## 9. Tácticas arquitectónicas

Las tácticas arquitectónicas representan mecanismos utilizados para
responder a los atributos de calidad y drivers que tienen mayor
influencia sobre la arquitectura del Marketplace.

Las tácticas seleccionadas se relacionan principalmente con rendimiento,
seguridad, disponibilidad, escalabilidad, consistencia, mantenibilidad y
trazabilidad.

### 9.1. Tácticas de rendimiento

Para mantener tiempos de respuesta adecuados se consideran las
siguientes tácticas:

#### Caché

Se utilizará caché para información que sea consultada frecuentemente y
que no requiera una lectura directa de la fuente de datos en cada
solicitud.

Entre los candidatos se encuentran:

- Catálogos.
- Productos.
- Información de negocios.
- Consultas frecuentes.

La información crítica del inventario no deberá utilizar caché de forma
que pueda producir información desactualizada durante una operación de
compra.

Esta táctica se relaciona con:

- DA-02 – Rendimiento.
- DA-01 – Escalabilidad.
- ADR-005 – Estrategia de caché.

#### Optimización de acceso a datos

Las consultas frecuentes deberán utilizar mecanismos adecuados de acceso
a los datos, considerando índices y consultas optimizadas.

Esta táctica busca reducir el tiempo requerido para operaciones como:

- Búsqueda de productos.
- Consulta de catálogos.
- Consulta de pedidos.
- Consulta de inventario.

### 9.2. Tácticas de seguridad

La arquitectura utilizará mecanismos de autenticación y autorización
para controlar el acceso a las funcionalidades y datos del sistema.

#### Autenticación

El sistema deberá verificar la identidad de los usuarios antes de
permitir el acceso a funcionalidades protegidas.

#### Autorización basada en roles

El acceso a las funcionalidades se controlará de acuerdo con el rol del
usuario.

Los roles principales son:

- Cliente.
- Negocio/Vendedor.
- Repartidor.
- Administrador.

#### Aislamiento entre negocios

Los datos pertenecientes a un negocio deberán permanecer aislados de
otros negocios.

Un negocio solamente podrá acceder o modificar la información que le
corresponda según las reglas de autorización.

Estas tácticas se relacionan con:

- DA-03 – Seguridad.
- ADR-006 – Autenticación y autorización.

### 9.3. Tácticas de disponibilidad

Para mantener la disponibilidad del sistema se consideran mecanismos
orientados a reducir el impacto de fallos y facilitar la recuperación.

#### Manejo de errores

Los componentes deberán manejar errores de manera controlada evitando
que un fallo localizado produzca innecesariamente la interrupción de
otras funcionalidades.

#### Recuperación ante fallos

Se deberán considerar mecanismos de recuperación de información y
servicios ante fallos.

#### Copias de seguridad

La información crítica deberá contar con mecanismos de respaldo para
permitir su recuperación ante incidentes.

#### Monitoreo

Se deberán registrar y supervisar eventos relevantes para identificar
problemas que puedan afectar la disponibilidad.

Estas tácticas se relacionan con:

- DA-04 – Disponibilidad.
- DA-07 – Trazabilidad.

### 9.4. Tácticas de escalabilidad

La solución se organizará inicialmente como un Monolito Modular, pero
mantendrá una separación interna que permita evolucionar determinados
módulos cuando el crecimiento del sistema lo requiera.

#### Modularidad

Las responsabilidades se dividirán en módulos independientes dentro del
monolito.

Esto permite modificar o ampliar determinadas funcionalidades sin
afectar innecesariamente otras partes del sistema.

#### Escalamiento progresivo

La infraestructura podrá aumentar su capacidad conforme crezcan:

- Usuarios.
- Negocios.
- Productos.
- Pedidos.
- Operaciones.

#### Procesamiento asíncrono

Las operaciones que no requieran una respuesta inmediata podrán
considerar procesamiento asíncrono cuando resulte necesario para reducir
la carga de las operaciones principales.

Estas tácticas se relacionan con:

- DA-01 – Escalabilidad.
- DA-06 – Mantenibilidad.
- ADR-001 – Monolito Modular.

### 9.5. Tácticas de consistencia

La consistencia del inventario constituye una preocupación
arquitectónica crítica.

#### Control de concurrencia

Las operaciones simultáneas que modifiquen el inventario deberán
controlarse para evitar que diferentes compras confirmen cantidades
superiores al stock disponible.

#### Operaciones transaccionales

Las operaciones relacionadas con la confirmación de una compra y la
actualización del inventario deberán ejecutarse de manera controlada,
evitando estados inconsistentes.

#### Validación de disponibilidad

Antes de confirmar una compra se deberá verificar que exista stock
suficiente.

#### Registro de movimientos

Los cambios realizados sobre el inventario deberán registrarse para
mantener trazabilidad sobre su origen.

Estas tácticas responden principalmente a:

- DA-05 – Consistencia del inventario.
- DA-07 – Trazabilidad.
- ADR-003 – Consistencia del inventario.

### 9.6. Tácticas de mantenibilidad

La mantenibilidad se abordará mediante separación de responsabilidades y
control de dependencias.

#### Separación de responsabilidades

Cada módulo deberá concentrarse en un conjunto definido de
responsabilidades.

#### Bajo acoplamiento

Los módulos deberán evitar dependencias innecesarias entre sí.

#### Alta cohesión

Las responsabilidades relacionadas deberán mantenerse agrupadas dentro
del mismo módulo o componente.

#### Abstracción de infraestructura

Las reglas de negocio no deberán depender directamente de bases de datos,
frameworks o proveedores externos.

Esta táctica se implementará mediante el enfoque de Clean Architecture.

Estas tácticas se relacionan con:

- DA-06 – Mantenibilidad.
- ADR-001 – Monolito Modular.
- ADR-002 – Clean Architecture.

### 9.7. Tácticas de trazabilidad

El sistema deberá registrar las operaciones relevantes para permitir su
seguimiento.

#### Registro de operaciones

Las operaciones importantes deberán generar registros que permitan
identificar qué ocurrió.

#### Identificación del responsable

Cuando corresponda, los registros deberán permitir identificar al
usuario que originó la operación.

#### Relación entre operaciones

Los registros deberán permitir relacionar operaciones como:

```text
Pedido
  ↓
Pago
  ↓
Actualización de inventario
  ↓
Movimiento de inventario
  ↓
Entrega

---

## 10. Arquitectura del sistema

La arquitectura del Marketplace se representa mediante diferentes vistas
que permiten describir el sistema desde distintos niveles de abstracción.

Se consideran las siguientes vistas:

- Vista de contexto.
- Vista de contenedores.
- Vista de componentes.
- Vista de arquitectura general.

Estas vistas permiten relacionar los actores externos, la aplicación,
los módulos internos, la persistencia y los servicios externos.

### 10.1. Vista de contexto

La vista de contexto representa al Marketplace como un único sistema y
muestra su relación con los principales actores externos.

Los actores identificados son:

- Cliente.
- Negocio.
- Repartidor.
- Administrador.

También se consideran servicios externos utilizados por la plataforma:

- Servicio externo de pagos.
- Servicio externo de notificaciones.

Las principales interacciones son:

| Actor / sistema externo | Interacción con el Marketplace |
|---|---|
| Cliente | Consulta productos, realiza compras y consulta pedidos. |
| Negocio | Gestiona productos, administra inventario y gestiona pedidos. |
| Repartidor | Consulta entregas, actualiza estados y confirma entregas. |
| Administrador | Administra y supervisa la plataforma. |
| Servicio de pagos | Permite solicitar y validar operaciones de pago. |
| Servicio de notificaciones | Permite enviar notificaciones desde la plataforma. |

El diagrama correspondiente se encuentra en:

`arquitectura/diagramas/01-diagrama-contexto.md`

### 10.2. Vista de contenedores

La vista de contenedores representa los principales componentes
tecnológicos y funcionales de la solución.

La arquitectura mantiene el estilo de **Monolito Modular**, por lo que
los módulos principales forman parte de una misma aplicación backend.

La estructura general está compuesta por:

```text
ACTORES
   │
   ▼
APLICACIÓN WEB / PWA
   │
   ▼
API / BACKEND
   │
   ▼
MONOLITO MODULAR
   │
   ├── Usuarios y Autenticación
   ├── Negocios
   ├── Productos y Catálogo
   ├── Inventario
   ├── Carrito
   ├── Pedidos Multivendedor
   ├── Pagos
   ├── Delivery
   ├── Administración
   └── Auditoría
   │
   ├──────────────► Base de datos
   │
   ├──────────────► Caché
   │
   ├──────────────► Servicio externo de pagos
   │
   └──────────────► Servicio externo de notificaciones
---

## 11. Diseño de componentes

El sistema se organiza internamente mediante módulos funcionales que
forman parte del Monolito Modular.

Cada módulo mantiene una responsabilidad específica y se relaciona con
los demás mediante las interfaces y casos de uso correspondientes.

La organización modular busca mantener una alta cohesión dentro de cada
módulo y reducir el acoplamiento innecesario entre ellos.

### 11.1. Usuarios y autenticación

Este módulo administra los usuarios de la plataforma y los mecanismos
relacionados con autenticación y autorización.

Sus responsabilidades principales son:

- Registro de usuarios.
- Autenticación.
- Gestión de roles.
- Control de acceso.
- Gestión de información básica del usuario.

Los roles considerados son:

- Cliente.
- Negocio/Vendedor.
- Repartidor.
- Administrador.

Este módulo debe aplicar las reglas de seguridad establecidas mediante
ADR-006.

### 11.2. Negocios

Este módulo administra los negocios registrados en la plataforma.

Sus responsabilidades incluyen:

- Registro de negocios.
- Administración de información comercial.
- Gestión de la relación entre usuarios y negocios.
- Administración de la información propia de cada negocio.

El módulo debe mantener el aislamiento de información entre diferentes
negocios.

Cada usuario con rol Negocio/Vendedor tiene como máximo un negocio, del que es responsable; este módulo es el dueño de esa relación y la expone a los demás módulos solo mediante su contrato público. La información pública de un negocio, incluido su estado, es consultable por cualquier usuario autenticado.

### 11.3. Productos y catálogo

Este módulo administra los productos que los negocios publican dentro
del Marketplace.

Sus principales responsabilidades son:

- Registro de productos.
- Actualización de productos.
- Publicación de productos.
- Consulta de productos.
- Organización del catálogo.
- Consulta de información disponible para los clientes.

El catálogo constituye una de las principales fuentes de consultas
frecuentes, por lo que podrá utilizar la estrategia de caché definida en
ADR-005.

### 11.4. Inventario

El módulo de inventario administra las existencias de productos
pertenecientes a los diferentes negocios.

Sus responsabilidades principales son:

- Consultar stock.
- Validar disponibilidad.
- Actualizar stock.
- Registrar movimientos de inventario.

Este módulo representa una preocupación arquitectónica crítica debido a la
posibilidad de operaciones concurrentes.

Por ello, deberá aplicar las decisiones establecidas en ADR-003 para
evitar situaciones de sobreventa.

El módulo deberá mantener relación entre las operaciones que modifican
el stock y los movimientos de inventario generados.

### 11.5. Carrito

El módulo de carrito administra los productos seleccionados por el
cliente antes de confirmar un pedido.

Sus responsabilidades incluyen:

- Agregar productos.
- Modificar cantidades.
- Eliminar productos.
- Consultar contenido del carrito.
- Preparar la información necesaria para la creación del pedido.

El carrito constituye una etapa previa a la generación del pedido.

### 11.6. Pedidos multivendedor

El módulo de pedidos gestiona las compras realizadas por los clientes.

Debido al carácter multivendedor del sistema, un pedido general puede
contener productos pertenecientes a diferentes negocios.

Por ello, el módulo utiliza la relación:

```text
PEDIDO GENERAL
      │
      ├── Subpedido → Negocio A
      │
      ├── Subpedido → Negocio B
      │
      └── Subpedido → Negocio C

---

## 12. Persistencia y datos

### 12.1. Estrategia de persistencia

La persistencia del sistema estará centralizada mediante una base de
datos utilizada por los módulos del Monolito Modular.

El acceso a la persistencia será responsabilidad de la capa de
Infraestructura, manteniendo las reglas de negocio independientes de los
mecanismos concretos de almacenamiento.

Conceptualmente:

```text
MÓDULOS DEL MONOLITO
        │
        ▼
    APLICACIÓN
        │
        ▼
     DOMINIO
        │
        ▼
   INTERFACES
        │
        ▼
INFRAESTRUCTURA
        │
        ▼
   BASE DE DATOS
---

## 13. Integraciones y servicios externos

El Marketplace requiere comunicación con servicios externos para
complementar determinadas funcionalidades de la plataforma.

Las integraciones identificadas actualmente corresponden principalmente
a:

- Servicios externos de pago.
- Servicios externos de notificaciones.

Las integraciones se realizarán manteniendo separadas las reglas
principales del negocio respecto de los detalles de cada proveedor.

### 13.1. Integración con servicios de pago

El procesamiento de pagos se realizará mediante una abstracción interna
que permitirá comunicarse con proveedores externos.

La arquitectura utilizará un adaptador para implementar la comunicación
con el proveedor concreto.

Conceptualmente:

```text
                  MARKETPLACE
                       │
                       ▼
                CASO DE USO
                Procesar pago
                       │
                       ▼
               INTERFAZ DE PAGO
                       │
                       ▼
                ADAPTADOR DE PAGO
                       │
                       ▼
             PROVEEDOR EXTERNO
                 DE PAGOS

---

## 14. Seguridad

La seguridad es uno de los principales drivers arquitectónicos del
Marketplace debido a que la plataforma gestiona información de usuarios,
negocios, productos, pedidos y operaciones de compra.

La arquitectura deberá controlar el acceso a las funcionalidades y
mantener aislada la información perteneciente a los diferentes negocios.

### 14.1. Autenticación

El sistema deberá verificar la identidad de los usuarios antes de
permitir el acceso a funcionalidades protegidas.

La autenticación forma parte de las responsabilidades del módulo de
Usuarios y Autenticación.

El proceso conceptual es:

```text
USUARIO
   │
   ▼
AUTENTICACIÓN
   │
   ▼
IDENTIDAD VALIDADA
   │
   ▼
ACCESO A LA PLATAFORMA

---

## 15. Disponibilidad y recuperación ante fallos

La disponibilidad constituye uno de los atributos de calidad relevantes
del Marketplace.

La plataforma debe mantenerse disponible para permitir que los clientes
consulten productos y realicen operaciones, mientras los negocios
gestionan sus productos, inventarios y pedidos.

La estrategia de disponibilidad se relaciona directamente con el
**DA-04 – Disponibilidad**.

### 15.1. Manejo de errores

Los componentes del sistema deberán manejar los errores de manera
controlada.

Un fallo localizado no debería provocar innecesariamente la interrupción
de funcionalidades que puedan continuar operativas.

Conceptualmente:

```text
OPERACIÓN
    │
    ▼
 COMPONENTE
    │
    ├──── Operación correcta ────► RESPUESTA
    │
    └──── Error ────────────────► MANEJO CONTROLADO
                                      │
                                      ▼
                                   REGISTRO
                                      │
                                      ▼
                                  RESPUESTA

---

## 16. Escalabilidad y evolución arquitectónica

La arquitectura debe permitir que el Marketplace crezca progresivamente
conforme aumente la cantidad de usuarios, negocios, productos, pedidos y
operaciones.

Esta preocupación responde principalmente al **DA-01 – Escalabilidad** y
se relaciona directamente con el **DA-06 – Mantenibilidad**.

### 16.1. Estrategia de crecimiento

La solución se implementará inicialmente como un **Monolito Modular**.

Esta decisión permite comenzar con una arquitectura integrada y reducir la
complejidad inicial de despliegue y operación.

Al mismo tiempo, la separación interna por módulos permitirá mantener
organizadas las responsabilidades del sistema.

La evolución se plantea de forma progresiva:

```text
                 MONOLITO MODULAR
                        │
                        ▼
              CRECIMIENTO DEL SISTEMA
                        │
          ┌─────────────┼─────────────┐
          ▼             ▼             ▼
       Usuarios      Negocios       Pedidos
          │             │             │
          └─────────────┼─────────────┘
                        │
                        ▼
              IDENTIFICACIÓN DE
              NECESIDADES DE ESCALA
                        │
                        ▼
              EVOLUCIÓN DE MÓDULOS
---

## 17. Relación entre arquitectura y requisitos

La trazabilidad arquitectónica permite relacionar los requisitos y
atributos de calidad del sistema con los drivers y las decisiones
arquitectónicas adoptadas.

Esta relación permite justificar cómo las principales necesidades del
Marketplace influyen en la estructura y evolución de la arquitectura.

### 17.1. Requisitos y atributos de calidad

Los principales requisitos arquitectónicamente significativos se
relacionan con los siguientes atributos de calidad:

| Requisito | Atributo de calidad | Driver relacionado |
|---|---|---|
| RF-04 – Asignación de roles | Seguridad | DA-03 |
| RF-05 – Control de acceso | Seguridad | DA-03 |
| RF-22 – Disponibilidad del producto según inventario | Consistencia | DA-05 |
| RF-27 – Registro de movimientos de inventario | Trazabilidad | DA-07 |
| RF-28 – Actualización del inventario | Consistencia | DA-05 |
| RF-29 – Prevención de compras sin stock suficiente | Consistencia | DA-05 |
| RF-30 – Consistencia ante operaciones simultáneas | Consistencia | DA-05 |

Los requisitos relacionados con rendimiento, escalabilidad,
disponibilidad, seguridad, consistencia, mantenibilidad, trazabilidad y
usabilidad también se encuentran representados mediante los atributos
de calidad definidos en el sistema.

### 17.2. Atributos de calidad y drivers

La relación principal entre atributos de calidad y drivers es:

| Atributo de calidad | Driver |
|---|---|
| Rendimiento | DA-02 |
| Escalabilidad | DA-01 |
| Seguridad | DA-03 |
| Disponibilidad | DA-04 |
| Consistencia | DA-05 |
| Mantenibilidad | DA-06 |
| Trazabilidad | DA-07 |
| Usabilidad | DA-08 |

Esta relación permite utilizar los atributos de calidad como base para
identificar las principales preocupaciones arquitectónicas.

### 17.3. Drivers y decisiones arquitectónicas

Los drivers arquitectónicos se relacionan con las decisiones
documentadas mediante ADR de la siguiente manera:

| Driver | Decisión arquitectónica relacionada |
|---|---|
| DA-01 – Escalabilidad | ADR-001 – Monolito Modular |
| DA-02 – Rendimiento | ADR-005 – Estrategia de caché |
| DA-03 – Seguridad | ADR-006 – Autenticación y autorización |
| DA-04 – Disponibilidad | ADR-001 – Monolito Modular |
| DA-05 – Consistencia del inventario | ADR-003 – Consistencia del inventario |
| DA-06 – Mantenibilidad | ADR-001 – Monolito Modular / ADR-002 – Clean Architecture |
| DA-07 – Trazabilidad | ADR-007 – Pedidos Multivendedor / ADR-008 – Delivery |
| DA-08 – Usabilidad | ADR-007 – Pedidos Multivendedor / ADR-008 – Delivery |

Las relaciones anteriores representan las principales correspondencias
entre los drivers y las decisiones arquitectónicas documentadas.

### 17.4. Decisiones y componentes

Las decisiones arquitectónicas se reflejan en los principales
componentes del sistema:

| Decisión | Componentes afectados |
|---|---|
| ADR-001 – Monolito Modular | Todos los módulos del backend |
| ADR-002 – Clean Architecture | Organización interna de los módulos |
| ADR-003 – Consistencia del inventario | Inventario / Pedidos |
| ADR-004 – Integración de pagos | Pagos / Infraestructura |
| ADR-005 – Estrategia de caché | Catálogo |
| ADR-006 – Autenticación y autorización | Usuarios / Todos los módulos protegidos |
| ADR-007 – Pedidos Multivendedor | Pedidos / Negocios / Inventario |
| ADR-008 – Delivery | Delivery / Pedidos / Repartidores |
| ADR-009 – Stack tecnológico y sesión | Infraestructura de todos los módulos / Usuarios y autenticación |

### 17.5. Cadena de trazabilidad

La relación completa puede representarse de manera conceptual como:

```text
REQUISITOS
    │
    ▼
ATRIBUTOS DE CALIDAD
    │
    ▼
DRIVERS ARQUITECTÓNICOS
    │
    ▼
DECISIONES ARQUITECTÓNICAS
    │
    ▼
MÓDULOS Y COMPONENTES

---

## 18. Riesgos, restricciones y compromisos arquitectónicos

Toda decisión arquitectónica implica ventajas, restricciones y
compromisos que deben ser considerados durante la evolución del sistema.

### 18.1. Riesgos arquitectónicos

Se identifican los siguientes riesgos principales:

| ID | Riesgo | Impacto | Mitigación |
|---|---|---|---|
| R-01 | Crecimiento de usuarios, negocios y pedidos | Alto | Mantener modularidad y permitir escalamiento progresivo. |
| R-02 | Sobreventa de productos | Muy alto | Control de concurrencia y consistencia del inventario. |
| R-03 | Fallos de servicios externos | Alto | Aislamiento mediante adaptadores y manejo controlado de errores. |
| R-04 | Acceso no autorizado a información | Muy alto | Autenticación, autorización y aislamiento entre negocios. |
| R-05 | Aumento de complejidad del monolito | Alto | Separación modular y aplicación de Clean Architecture. |
| R-06 | Información desactualizada en caché | Medio | Utilización selectiva de caché y exclusión de operaciones críticas de inventario. |
| R-07 | Pérdida de información | Alto | Considerar mecanismos de respaldo y recuperación. |

### 18.2. Restricciones arquitectónicas

La arquitectura se encuentra condicionada por las siguientes
restricciones:

#### Monolito Modular como estrategia inicial

La solución se desarrollará inicialmente como un Monolito Modular.

No se establece una arquitectura de microservicios como punto de partida.

#### Separación mediante Clean Architecture

Los módulos deberán mantener una separación clara entre:

- Presentación.
- Aplicación.
- Dominio.
- Infraestructura.

Las reglas principales del negocio deberán permanecer independientes de
los detalles tecnológicos externos.

#### Modelo multivendedor

La plataforma deberá permitir que múltiples negocios operen dentro del
mismo sistema.

Esto requiere mantener correctamente aislados sus productos,
inventarios, pedidos y demás información correspondiente.

#### Consistencia del inventario

La arquitectura deberá considerar la concurrencia sobre el inventario
como una preocupación crítica.

No será suficiente realizar la validación de stock únicamente desde la
interfaz.

#### Dependencia de servicios externos

Las operaciones de pago y notificaciones pueden depender de servicios
externos.

La arquitectura deberá contemplar el comportamiento ante fallos o
indisponibilidad de estos servicios.

### 18.3. Compromisos del Monolito Modular

La selección del Monolito Modular representa un compromiso entre
simplicidad inicial y capacidad de evolución.

#### Ventajas

- Menor complejidad inicial de despliegue.
- Menor complejidad operativa.
- Comunicación interna simplificada.
- Desarrollo inicial más controlado.
- Separación lógica mediante módulos.
- Posibilidad de evolución futura.

#### Compromisos

- Los módulos permanecen dentro de una misma aplicación.
- Un problema en la aplicación puede afectar a diferentes módulos.
- El crecimiento excesivo del monolito puede aumentar su complejidad.
- La separación de módulos debe mantenerse mediante disciplina
  arquitectónica.

Por ello, la modularidad interna constituye una preocupación
fundamental.

### 18.4. Compromisos de Clean Architecture

Clean Architecture favorece la mantenibilidad y la independencia de las
reglas de negocio respecto de la infraestructura.

Sin embargo, introduce una mayor estructura interna y requiere mantener
claramente las responsabilidades y dependencias entre capas.

El principal compromiso consiste en aceptar una mayor organización
interna a cambio de facilitar la evolución y mantenimiento del sistema.

### 18.5. Compromisos de consistencia

La prevención de sobreventa requiere mecanismos de control de
concurrencia y operaciones de actualización consistentes.

Esto puede incrementar la complejidad de las operaciones relacionadas con
el inventario frente a una implementación que solamente consulte el
stock.

El sistema prioriza la consistencia del inventario sobre una
actualización simplificada que pudiera producir estados incorrectos.

### 18.6. Compromisos de caché

La utilización de caché puede mejorar el rendimiento y reducir consultas
repetitivas.

Sin embargo, también introduce el riesgo de trabajar con información
desactualizada.

Por este motivo, la arquitectura utiliza una estrategia de caché
selectiva.

La información crítica relacionada con la disponibilidad del inventario
deberá manejarse con especial cuidado.

### 18.7. Compromisos de integraciones externas

La integración con proveedores externos permite incorporar capacidades
especializadas sin implementarlas completamente dentro del Marketplace.

Sin embargo, introduce dependencias externas que pueden presentar:

- Indisponibilidad.
- Errores de comunicación.
- Cambios de comportamiento.
- Respuestas inesperadas.

Para reducir este acoplamiento se utilizarán abstracciones y adaptadores
en la infraestructura.

### 18.8. Evolución de los compromisos

Los compromisos arquitectónicos deberán revisarse conforme evolucione el
sistema.

Si las condiciones de operación cambian significativamente, podrán
reevaluarse las decisiones arquitectónicas mediante nuevos ADR.

La evolución deberá mantener trazabilidad respecto de:

```text
Problema
   ↓
Driver arquitectónico
   ↓
Decisión
   ↓
Implementación
   ↓
Evaluación
   ↓
Nueva decisión, si corresponde

---

## 19. Trazabilidad arquitectónica

La trazabilidad arquitectónica permite relacionar los requisitos del
sistema con los drivers arquitectónicos, las decisiones tomadas y los
componentes que implementarán dichas decisiones.

Esta relación permite verificar que las principales decisiones de
arquitectura responden a necesidades reales del sistema y que los
atributos de calidad considerados tienen mecanismos concretos dentro de
la solución.

---

### 19.1. Requisitos → Drivers

Los requisitos funcionales y atributos de calidad identificados en el
sistema tienen influencia directa sobre los drivers arquitectónicos.

| Requisitos / atributos relacionados | Driver arquitectónico |
|---|---|
| Gestión de usuarios, roles y control de acceso | DA-03 — Seguridad |
| Gestión de negocios y crecimiento de la plataforma | DA-01 — Escalabilidad |
| Consulta de productos y catálogos | DA-02 — Rendimiento |
| Gestión de inventario y disponibilidad | DA-05 — Consistencia |
| Compras simultáneas y prevención de sobreventa | DA-05 — Consistencia |
| Gestión de pedidos multivendedor | DA-05 — Consistencia / DA-06 — Mantenibilidad |
| Integración con servicios externos de pago | DA-06 — Mantenibilidad / DA-04 — Disponibilidad |
| Gestión de delivery y seguimiento | DA-04 — Disponibilidad / DA-07 — Trazabilidad |
| Registro de operaciones relevantes | DA-07 — Trazabilidad |
| Interacción de clientes, negocios y repartidores | DA-08 — Usabilidad |
| Consultas frecuentes de productos y catálogos | DA-02 — Rendimiento |
| Crecimiento progresivo de usuarios, negocios y pedidos | DA-01 — Escalabilidad |

Los requisitos relacionados con el inventario tienen especial importancia
debido a la necesidad de evitar situaciones de sobreventa cuando
diferentes clientes realizan operaciones simultáneas.

---

### 19.2. Drivers → Decisiones

Los drivers arquitectónicos identificados fueron utilizados como base
para establecer las decisiones arquitectónicas registradas mediante ADR.

| Driver | Decisiones arquitectónicas relacionadas |
|---|---|
| DA-01 — Escalabilidad | ADR-001 — Monolito Modular; ADR-005 — Estrategia de caché |
| DA-02 — Rendimiento | ADR-001 — Monolito Modular; ADR-005 — Estrategia de caché |
| DA-03 — Seguridad | ADR-002 — Clean Architecture; ADR-006 — Autenticación y autorización; ADR-009 — Stack tecnológico y sesión |
| DA-04 — Disponibilidad | ADR-001 — Monolito Modular; ADR-004 — Integración de pagos; ADR-008 — Delivery |
| DA-05 — Consistencia | ADR-001 — Monolito Modular; ADR-003 — Consistencia del inventario; ADR-007 — Pedidos multivendedor |
| DA-06 — Mantenibilidad | ADR-001 — Monolito Modular; ADR-002 — Clean Architecture; ADR-004 — Integración de pagos; ADR-009 — Stack tecnológico y sesión |
| DA-07 — Trazabilidad | ADR-006 — Autenticación y autorización; módulos de Auditoría y Pedidos |
| DA-08 — Usabilidad | ADR-007 — Pedidos multivendedor; ADR-008 — Delivery |

El Monolito Modular responde principalmente a los drivers de
escalabilidad, consistencia y mantenibilidad, al permitir separar
responsabilidades dentro de una aplicación integrada.

La Clean Architecture responde principalmente a la necesidad de mantener
separadas las reglas de negocio de los detalles tecnológicos y facilitar
la evolución del sistema.

La consistencia del inventario se aborda específicamente mediante el
ADR-003, mientras que la gestión de pedidos multivendedor se aborda
mediante el ADR-007.

---

### 19.3. Decisiones → Componentes

Las decisiones arquitectónicas se materializan mediante componentes y
módulos concretos del sistema.

| Decisión | Componentes / módulos afectados |
|---|---|
| ADR-001 — Monolito Modular | Usuarios, Negocios, Catálogo, Inventario, Carrito, Pedidos, Pagos, Recojo, Delivery, Notificaciones, Administración y Auditoría |
| ADR-002 — Clean Architecture | Presentación, Aplicación, Dominio e Infraestructura de todos los módulos |
| ADR-003 — Consistencia del inventario | Inventario, Pedidos y Base de datos |
| ADR-004 — Integración de pagos | Pagos, interfaz de pago, adaptador de pago y proveedor externo |
| ADR-005 — Estrategia de caché | Catálogo, consultas de productos y componente de caché |
| ADR-006 — Autenticación y autorización | Usuarios, autenticación, autorización, Administración y módulos protegidos |
| ADR-007 — Pedidos multivendedor | Carrito, Pedidos, Subpedidos, Negocios e Inventario |
| ADR-008 — Gestión de delivery | Delivery, Pedidos, Repartidor, Notificaciones y Recojo |
| ADR-009 — Stack tecnológico y sesión | Infraestructura de todos los módulos; Usuarios y autenticación; Base de datos |

El diseño del pedido multivendedor utiliza un pedido general y subpedidos
por negocio, permitiendo mantener la compra general del cliente y, al
mismo tiempo, separar las responsabilidades de cada vendedor.

De esta manera, las decisiones arquitectónicas no permanecen únicamente
como documentación conceptual, sino que se reflejan directamente en la
estructura de los componentes del sistema.

---

### 19.4. Componentes → Atributos de calidad

Los principales componentes de la solución contribuyen al cumplimiento
de los atributos de calidad definidos.

| Componente | Atributos de calidad relacionados |
|---|---|
| Usuarios y autenticación | Seguridad, mantenibilidad, trazabilidad |
| Negocios | Escalabilidad, usabilidad, mantenibilidad |
| Productos y catálogo | Rendimiento, escalabilidad, usabilidad |
| Inventario | Consistencia, rendimiento, trazabilidad |
| Carrito | Rendimiento, usabilidad, consistencia |
| Pedidos | Consistencia, trazabilidad, mantenibilidad |
| Pagos | Seguridad, disponibilidad, mantenibilidad |
| Delivery | Disponibilidad, trazabilidad, usabilidad |
| Notificaciones | Disponibilidad, usabilidad |
| Administración | Seguridad, trazabilidad, mantenibilidad |
| Auditoría | Trazabilidad, seguridad |
| Base de datos | Consistencia, disponibilidad, rendimiento |
| Caché | Rendimiento, escalabilidad |

La relación puede resumirse de la siguiente manera:

```text
REQUISITOS
    │
    ▼
DRIVERS ARQUITECTÓNICOS
    │
    ▼
DECISIONES ARQUITECTÓNICAS
    │
    ▼
COMPONENTES Y MÓDULOS
    │
    ▼
ATRIBUTOS DE CALIDAD
---

## 20. Conclusiones
El diseño arquitectónico propuesto para el Marketplace Multivendedor
responde a las principales necesidades funcionales y de calidad
identificadas durante el análisis del sistema.
Se seleccionó un Monolito Modular como estilo arquitectónico
principal debido a que permite desarrollar inicialmente una solución
integrada, manteniendo separadas las responsabilidades de los principales
módulos y evitando introducir desde el inicio la complejidad operacional
de una arquitectura distribuida.
Como enfoque interno se adoptó Clean Architecture, organizando la
solución en las capas de presentación, aplicación, dominio e
infraestructura. Esta organización permite mantener las reglas
principales del negocio separadas de los mecanismos tecnológicos
utilizados por la plataforma.
Los principales riesgos arquitectónicos relacionados con la consistencia
del inventario, seguridad, integración con servicios externos,
rendimiento y gestión de pedidos multivendedor fueron abordados mediante
decisiones arquitectónicas específicas.
En particular, la consistencia del inventario constituye un aspecto
crítico debido a la posibilidad de recibir operaciones simultáneas sobre
un mismo producto. Por ello, la arquitectura contempla mecanismos de
control de concurrencia y actualización consistente del stock.
Asimismo, la estructura de pedido general y subpedidos por negocio
permite representar correctamente las compras que contienen productos
pertenecientes a diferentes vendedores, manteniendo la separación lógica
necesaria para su gestión.
La arquitectura propuesta proporciona una base modular y mantenible para
la implementación inicial del Marketplace y, al mismo tiempo, permite
una evolución futura de aquellos componentes que eventualmente requieran
mayor capacidad de procesamiento, independencia o escalabilidad.
Finalmente, la trazabilidad establecida entre requisitos, drivers,
decisiones y componentes permite justificar las principales decisiones
arquitectónicas y facilita el mantenimiento y evolución de la
documentación durante las siguientes etapas del proyecto.
---

## 21. Referencias
