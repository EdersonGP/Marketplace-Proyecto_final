# Software Design Description (SDD)

## Sistema de Comercio Electrónico Multivendedor para la Gestión Integral de Productos, Pedidos, Pagos e Inventario

**Estado del documento**: consolidación arquitectónica sobre el código real del repositorio (módulos Usuarios, Negocios, Productos y Auditoría implementados). Última revisión de las evidencias de calidad citadas: ejecuciones del 2026-11-05 y, para k6, del 2026-11-18 (`reports/quality/summary/`).

---

## 1. Introducción

### 1.1. Propósito

El presente Software Design Description (SDD) documenta la arquitectura del **Sistema de Comercio Electrónico Multivendedor para la Gestión Integral de Productos, Pedidos, Pagos e Inventario** (*Marketplace Multivendedor*): sus decisiones arquitectónicas, estructuras, componentes, relaciones y mecanismos.

Es el documento central que conecta, de extremo a extremo:

```text
REQUISITOS → ATRIBUTOS DE CALIDAD → DRIVERS → DECISIONES (ADR) → ARQUITECTURA
          → MÓDULOS → IMPLEMENTACIÓN → PRUEBAS → MEDICIÓN DE CALIDAD → EVIDENCIAS
```

No sustituye a los documentos que enlaza (requisitos, ADR, especificaciones de funcionalidades, contratos y reportes): los **resume y los referencia**.

### 1.2. Alcance

El sistema será una plataforma de comercio electrónico multivendedor que permitirá a diferentes tipos de negocios crear y administrar su presencia comercial dentro de una plataforma común.

El alcance **previsto** contempla: gestión de usuarios, de negocios y de productos; publicación y consulta de catálogos; gestión y consulta del inventario; carrito; pedidos; pagos; recojo en el local; entrega a domicilio mediante delivery; gestión de repartidores; notificaciones; administración de la plataforma; y auditoría y trazabilidad de las operaciones principales.

El alcance **implementado a la fecha** es una parte de él (ver [§19](#19-estado-actual-de-implementación)): usuarios, autenticación y roles; negocios; gestión de productos; y el registro de eventos de seguridad.

Quedan fuera del alcance inicial: sistema contable completo, facturación electrónica avanzada, integración con múltiples empresas de transporte, recomendaciones mediante inteligencia artificial, programa de fidelización, expansión internacional y aplicaciones móviles nativas independientes para cada actor.

### 1.3. Objetivos del documento

1. Describir la arquitectura (estilo, enfoque, módulos, capas y dependencias) y justificarla con los drivers y las decisiones (ADR).
2. Diferenciar con claridad lo **implementado**, lo **en desarrollo** y lo **planificado**.
3. Definir los atributos de calidad de forma **medible** (escenario, métrica, umbral, herramienta, evidencia) y separar el criterio del resultado.
4. Mantener la trazabilidad requisito → historia → atributo → driver → ADR → módulo → componente → prueba → evidencia.
5. Servir de guía para la presentación y la defensa de las decisiones arquitectónicas, incluidos sus *trade-offs*.

**Convención de estados.** Se usan de forma consistente en todo el documento:

| Estado | Significado |
|---|---|
| **IMPLEMENTADO** | Existe código en `backend/src/modules/` con pruebas que se ejecutan. |
| **EN DESARROLLO** | Hay código parcial de una funcionalidad aún no completa. (Hoy ningún módulo está en este estado.) |
| **PLANIFICADO** | Está decidido o especificado en la documentación, pero **no existe código**. |
| **PASS / FAIL** | Resultado de una medición **ejecutada**, con evidencia en `reports/quality/`. |
| **PENDIENTE** | Hay un requisito, una decisión o una medición identificados que **no se han resuelto o ejecutado**: una medición definida que no se corrió (no se informa ningún valor) o una decisión que se difiere (por ejemplo RNF-09). |

### 1.4. Referencias arquitectónicas

| Tipo | Documentos |
|---|---|
| Propuesta | [docs/propuesta/01-descripcion-y-alcance.md](../propuesta/01-descripcion-y-alcance.md) |
| Requisitos | [02 actores y casos de uso](../../requisitos/02-actores-y-casos-de-uso.md) · [03 requisitos funcionales](../../requisitos/03-requisitos-funcionales.md) · [04 atributos de calidad](../../requisitos/04-atributos-de-calidad.md) · [05 drivers](../../requisitos/05-drivers-arquitectonicos.md) · [historias de usuario](../../analisis-del-sistema/01-historias-de-usuario.md) |
| Decisiones | [ADR-001 a ADR-009](../../arquitectura/decisiones/) (ver [§7](#7-decisiones-arquitectónicas)) |
| Arquitectura | [estilo](../../arquitectura/estilo-arquitectonico.md) · [enfoque](../../arquitectura/enfoque/enfoque-arquitectonico.md) · [diagramas](../../arquitectura/diagramas/README.md) |
| Funcionalidades | [001 Usuarios](../../specs/001-usuarios-autenticacion-roles/spec.md) · [002 Negocios](../../specs/002-gestion-negocios/spec.md) · [003 Productos](../../specs/003-gestion-productos/spec.md) |
| Calidad | [atributos](../calidad/atributos-de-calidad.md) · [herramientas](../calidad/herramientas-y-medicion.md) · [trazabilidad](../calidad/trazabilidad.md) · [evidencias](../../reports/quality/README.md) |
| Contratos | [OpenAPI](../api/openapi.yaml) · [colección Postman](../api/postman/marketplace-productos.postman_collection.json) |

---

## 2. Descripción y alcance del sistema

### 2.1. Problema que resuelve

Muchos negocios gestionan la publicación de sus productos, la disponibilidad, los pedidos y el inventario mediante herramientas separadas o procesos manuales. Esto genera diferencias entre el stock disponible y el real, dificultades para gestionar pedidos y poca información para el cliente sobre disponibilidad y modalidades de entrega. Los clientes, además, deben buscar productos y negocios por diferentes medios.

El problema central es la falta de una plataforma integrada que permita a diferentes negocios gestionar sus productos e inventario y, al mismo tiempo, facilite a los clientes la búsqueda, reserva, compra y recepción de productos.

### 2.2. Objetivos del sistema

**Objetivo general.** Desarrollar una plataforma de comercio electrónico multivendedor que permita a diferentes negocios gestionar sus productos, catálogos, inventarios y pedidos, facilitando a los clientes la búsqueda, reserva o compra de productos y su recepción mediante recojo en local o delivery.

**Objetivos específicos.** Registrar y administrar negocios; registrar y publicar productos; gestionar y consultar el inventario; facilitar la búsqueda y consulta de productos; implementar un carrito; gestionar pedidos y sus estados; incorporar pagos; permitir recojo en local o delivery; gestionar entregas mediante repartidores; y proporcionar trazabilidad sobre las operaciones principales.

### 2.3. Descripción general del sistema

El Marketplace centraliza la interacción entre negocios y clientes. Cada negocio administra sus productos, precios, catálogo e inventario; los productos publicados quedan disponibles para consulta de los clientes, que los seleccionan en un carrito, realizan una reserva o compra, pagan y eligen **recojo en el local** o **delivery** (gestionado por un repartidor asignado).

El flujo general se muestra abajo; los tramos marcados corresponden a lo implementado hoy:

```text
NEGOCIO ── registra su negocio ............................ [IMPLEMENTADO]
   ├── Registra productos, define precios y los publica ... [IMPLEMENTADO]
   └── Gestiona inventario ................................ [PLANIFICADO]
            │
            ▼
         CATÁLOGO (consulta por el Cliente) ............... [PLANIFICADO]
            │
            ▼
         CARRITO → PEDIDO → PAGO ........................... [PLANIFICADO]
                              │
                      ┌───────┴───────┐
                      ▼               ▼
                RECOJO LOCAL      DELIVERY → REPARTIDOR → ENTREGA ... [PLANIFICADO]
```

### 2.4. Funcionalidades principales

| # | Funcionalidad | Requisitos | Estado |
|---|---|---|---|
| 1 | Usuarios, autenticación y roles | RF-01 a RF-05 | IMPLEMENTADO |
| 2 | Negocios | RF-06 a RF-10 | IMPLEMENTADO |
| 3 | Gestión de productos | RF-11 a RF-17 | IMPLEMENTADO |
| 4 | Catálogo y búsqueda (consulta por Clientes) | RF-18 a RF-23 | PLANIFICADO |
| 5 | Inventario | RF-24 a RF-30 | PLANIFICADO |
| 6 | Carrito | RF-31 a RF-39 | PLANIFICADO |
| 7 | Pedidos multivendedor | RF-40 a RF-53 | PLANIFICADO |
| 8 | Pagos | RF-54 a RF-64 | PLANIFICADO |
| 9 | Recojo en el local | RF-65 a RF-71 | PLANIFICADO |
| 10 | Delivery y repartidores | RF-72 a RF-83 | PLANIFICADO |
| 11 | Notificaciones | RF-84 a RF-89 | PLANIFICADO |
| 12 | Administración | RF-90 a RF-96 | PLANIFICADO (la asignación de roles, RF-93, ya existe dentro de Usuarios) |
| 13 | Auditoría | RF-97 a RF-101 | IMPLEMENTADO solo para eventos de seguridad; la auditoría de pedidos, pagos, inventario y entregas (RF-97, RF-100) y su consulta (RF-101) son PLANIFICADAS (ver [§10.9](#109-auditoría)) |

---

## 3. Actores y casos de uso

Fuente: [requisitos/02](../../requisitos/02-actores-y-casos-de-uso.md). Cuatro actores principales:

| Actor | Descripción | Casos de uso principales | Cobertura implementada |
|---|---|---|---|
| **Cliente** | Consulta productos, realiza reservas o compras y selecciona la modalidad de recepción. | Registrarse, iniciar sesión, gestionar su perfil, buscar y filtrar productos, consultar negocios y su ubicación, carrito, pedido, pago, seguimiento e historial, cancelación y confirmación de recepción. | Registrarse, iniciar sesión, perfil y consulta de la información pública de un negocio. El resto es PLANIFICADO. |
| **Negocio/Vendedor** | Administra su tienda, productos, inventario y pedidos. | Registrar y actualizar su negocio y su ubicación, activarlo o desactivarlo, gestionar productos y precios, publicar en el catálogo, gestionar inventario y subpedidos. | Negocio y productos completos (registro, actualización, ubicación, estado, precio, categoría, publicación). Inventario y subpedidos son PLANIFICADOS. |
| **Repartidor** | Realiza las entregas a domicilio asignadas. | Consultar entregas, actualizar su estado y confirmar la entrega. | El rol existe en Usuarios; sus casos de uso son PLANIFICADOS. |
| **Administrador** | Supervisa y administra la plataforma. | Consultar negocios, usuarios y pedidos; asignar roles; activar o desactivar negocios; consultar auditoría. | Asignación de roles y primer Administrador (script de arranque). El resto es PLANIFICADO. |

Las historias de usuario que concretan estos casos de uso están en [analisis-del-sistema/01-historias-de-usuario.md](../../analisis-del-sistema/01-historias-de-usuario.md); HU-01 a HU-12 tienen implementación (los criterios HU-11 CA-02 y HU-12 CA-02 dependen de módulos PLANIFICADOS: Carrito y Catálogo, según las notas de ese documento).

---

## 4. Requisitos arquitectónicamente relevantes

Son los que influyen directamente en la estructura, el comportamiento, la comunicación, la seguridad, la persistencia o la evolución. No todos los requisitos funcionales tienen el mismo impacto arquitectónico.

### 4.1. Requisitos funcionales relevantes

| ID | Requisito | Impacto arquitectónico | Estado |
|---|---|---|---|
| RF-04 | Asignar roles según el tipo de usuario | Mecanismo centralizado de roles y autorización | IMPLEMENTADO |
| RF-05 | Controlar el acceso según el rol | Arquitectura de seguridad y control de acceso (política reutilizable, ADR-006) | IMPLEMENTADO |
| RF-09 / RF-10 | Activar o desactivar un negocio; consultar su información pública | Aislamiento por negocio; consulta abierta a cualquier usuario autenticado | IMPLEMENTADO |
| RF-11 a RF-16 | Registrar y actualizar productos, precio, categoría, activación | Pertenencia del producto al negocio de la sesión (RNF-13) | IMPLEMENTADO |
| RF-17 | Publicar productos en el catálogo del negocio | Separar la gestión de productos de su exposición en el catálogo | IMPLEMENTADO (gestión); consulta PLANIFICADA |
| RF-22 | Mostrar la disponibilidad según el inventario | Integración entre catálogo e inventario | PLANIFICADO |
| RF-27 | Registrar los movimientos de inventario | Persistencia y trazabilidad de movimientos | PLANIFICADO |
| RF-28 | Actualizar el inventario al confirmar una compra | Coordinación entre pedidos e inventario | PLANIFICADO |
| RF-29 | Impedir confirmar una compra sin stock suficiente | Validación de disponibilidad antes de confirmar | PLANIFICADO |
| RF-30 | Consistencia del inventario ante operaciones simultáneas | Control de concurrencia y consistencia transaccional | PLANIFICADO |

RF-29 y RF-30 tienen especial relevancia: el sistema debe evitar la **sobreventa** cuando varios clientes intentan adquirir simultáneamente unidades limitadas de un producto (ADR-003). Esta preocupación **aún no está implementada**; lo implementado aplica el mismo principio de control de concurrencia a negocios y productos ([§11.4](#114-concurrencia)).

### 4.2. Requisitos no funcionales

Definidos en [requisitos/04](../../requisitos/04-atributos-de-calidad.md):

| Grupo | RNF | Resumen | Cobertura actual |
|---|---|---|---|
| Rendimiento | RNF-01 a RNF-03 | Tiempos adecuados en consultas, con concurrencia y en operaciones críticas | Medida para Productos con k6 (QA-01: PASS) |
| Escalabilidad | RNF-04 a RNF-06 | Crecimiento progresivo sin rediseño completo | Respaldada por la modularidad; sin medición |
| Disponibilidad | RNF-07 a RNF-09 | Disponibilidad, aislamiento de fallos no críticos, recuperación | RNF-07/RNF-08: `GET /salud` y manejo de errores. **RNF-09 (recuperación y respaldos): PENDIENTE / DIFERIDO** — se definirá antes del despliegue productivo; no se han fijado RPO ni RTO |
| Seguridad | RNF-10 a RNF-14 | Autenticación, roles, comunicaciones, aislamiento entre negocios, información de compra y pago | RNF-10 a RNF-13 IMPLEMENTADOS; RNF-14 (pagos) PLANIFICADO |
| Consistencia | RNF-15 a RNF-18 | Inventario consistente, sin sobreventa, con movimientos trazables | PLANIFICADO (módulo Inventario) |

`requisitos/04` enumera también Mantenibilidad, Trazabilidad y Usabilidad entre sus atributos, pero **no define RNF para ellas** (el documento termina en RNF-18). Se registra como brecha documental en [§5](#5-atributos-de-calidad) y en [trazabilidad.md](../calidad/trazabilidad.md); no se inventaron RNF.

### 4.3. Restricciones

Restricciones derivadas de los requisitos:

- El acceso a las funcionalidades se controla según el rol del usuario (RNF-11).
- La información de un negocio no puede ser consultada o modificada por otro sin autorización (RNF-13).
- Las compras deben validar la disponibilidad y las actualizaciones de inventario deben ser consistentes ante concurrencia; los movimientos deben ser trazables (RNF-15 a RNF-18).
- La arquitectura debe crecer progresivamente y contemplar recuperación ante fallos.

Restricciones técnicas adoptadas ([ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md)):

- Backend en TypeScript sobre Node.js 22 con NestJS; PostgreSQL como base de datos única compartida; TypeORM con migraciones versionadas.
- Sesión en servidor con identificador opaco en cookie `HttpOnly`; credenciales con argon2id.
- Fuera del entorno local la aplicación solo acepta conexiones HTTPS (RNF-12).
- No se adopta una arquitectura de microservicios como punto de partida ([ADR-001](../../arquitectura/decisiones/ADR-001-monolito-modular.md)).

---

## 5. Atributos de calidad

Los atributos de calidad (AC-01 a AC-08) son los definidos en [requisitos/04](../../requisitos/04-atributos-de-calidad.md) y [requisitos/05](../../requisitos/05-drivers-arquitectonicos.md). Para hacerlos **medibles** se definieron escenarios con el prefijo **QA-nn** ([docs/calidad/atributos-de-calidad.md](../calidad/atributos-de-calidad.md)), hoy limitados al alcance real del módulo Productos. Son dos numeraciones distintas:

| Atributo (requisitos) | AC | Driver | Escenario medible |
|---|---|---|---|
| Rendimiento | AC-01 | DA-02 | QA-01 |
| Escalabilidad | AC-02 | DA-01 | — (sin escenario medible) |
| Disponibilidad | AC-03 | DA-04 | QA-06 |
| Seguridad | AC-04 | DA-03 | QA-02 |
| Consistencia | AC-05 | DA-05 | — (depende de Inventario) |
| Mantenibilidad | AC-06 | DA-06 | QA-03 y QA-04 (Testabilidad, subcaracterística) |
| Trazabilidad | AC-07 | DA-07 | — (sin escenario medible) |
| Usabilidad | AC-08 | DA-08 | — (sin interfaz de usuario) |
| *(Interoperabilidad: no figura en los requisitos)* | — | — | QA-05 |

**Principio de lectura.** *Prueba* comprueba que el comportamiento es correcto; *validación*, que la solución satisface el escenario; *medición*, que se obtiene un valor cuantitativo. Cada escenario fija su **umbral** (criterio) antes de medir y registra aparte el **resultado** y el **estado**. Los umbrales son **criterios propuestos** para un proyecto académico en una máquina local, revisables, y no son resultados. Tabla consolidada en [§15](#15-medición-de-atributos-de-calidad).

### 5.1. Rendimiento (AC-01 · QA-01)

- **Objetivo**: tiempos de respuesta adecuados en operaciones frecuentes (RNF-01 a RNF-03).
- **Escenario**: 5 vendedores ejecutan en bucle registrar, consultar, actualizar, cambiar el estado y publicar productos, durante unos 45 s, contra el backend y PostgreSQL locales.
- **Métrica y umbral**: latencia p50 < 200 ms, p95 < 500 ms, p99 < 1000 ms; throughput ≥ 10 req/s con 5 usuarios virtuales; tasa de error < 1 %.
- **Método y herramienta**: prueba de carga ligera con k6 (`backend/tests/performance/productos.js`).
- **Evidencia esperada**: `reports/quality/performance/productos-resumen.json`.
- **Resultado** (k6, 2026-11-18): p50 14,21 ms, p95 168,57 ms, p99 464,36 ms, throughput 17,23 req/s y 0 % de error (0 de 822 solicitudes), todos dentro del umbral; evidencia en `reports/quality/performance/productos-resumen.json`. Los valores son de una única ejecución local de 45 s con 5 VU.
- **Estado**: QA-01.1 a QA-01.5 **PASS**. Tácticas aplicadas: acceso por clave e índice por negocio, actualización de solo las columnas modificadas; la caché de ADR-005 es PLANIFICADA y la gestión no la usa.

### 5.2. Escalabilidad (AC-02)

- **Objetivo**: crecer progresivamente (RNF-04 a RNF-06) sin rediseño completo.
- **Escenario, métrica y umbral**: no definidos; no hay medición de escalabilidad.
- **Respaldo actual**: la modularidad verificada por herramienta (QA-03) y la base única con esquema por módulo permiten incorporar módulos nuevos sin tocar los existentes ([§17](#17-escalabilidad-y-evolución)).
- **Estado**: **PENDIENTE** (sin QA; ningún documento define su escenario medible).

### 5.3. Disponibilidad (AC-03 · QA-06)

- **Objetivo**: mantener disponibles las funciones principales y minimizar el impacto de fallos localizados (RNF-07, RNF-08). **RNF-09** (recuperación, copias de seguridad) está **PENDIENTE / DIFERIDO**: se definirá antes del despliegue productivo; no se han fijado RPO ni RTO ni existe implementación.
- **Escenario**: la API responde y un error en una operación no tumba el servicio.
- **Métrica y umbral**: pruebas de `GET /salud` aprobadas = 100 %; solicitudes exitosas durante la carga de QA-01 ≥ 99 %.
- **Método y herramienta**: Jest + supertest (`GET /salud`, 200 con la base disponible o 503 sin datos internos) y k6.
- **Evidencia**: `reports/quality/summary/jest-resultados.json` y `reports/quality/performance/`.
- **Estado**: QA-06.1 **PASS**; QA-06.2 **PASS** (100 % de 822 solicitudes en la ejecución de k6 del 2026-11-18). No hay alta disponibilidad (ni se pretende en este alcance).

### 5.4. Seguridad (AC-04 · QA-02)

- **Objetivo**: autenticar, autorizar por rol, aislar a los negocios y proteger las comunicaciones (RNF-10 a RNF-13).
- **Escenario**: un usuario sin sesión, con rol incorrecto o sin pertenencia al producto no puede leerlo ni modificarlo, y el intento queda registrado.
- **Métrica y umbral**: pruebas de rechazo (401/403) aprobadas = 100 %; alertas de riesgo Alto = 0.
- **Método y herramienta**: Jest + supertest con dos negocios reales (autorización); OWASP ZAP (análisis dinámico básico sin sesión).
- **Evidencia**: `reports/quality/summary/jest-resultados.json`, `reports/quality/security/zap-reporte.json`.
- **Estado**: QA-02.1 **PASS** (116/116); QA-02.2 **PASS** (0 alertas de riesgo Alto; ZAP 2.17.0, 2026-11-18). Detalle en [§13](#13-seguridad).

### 5.5. Consistencia (AC-05)

- **Objetivo**: inventario consistente, sin sobreventa (RNF-15 a RNF-18).
- **Estado**: **PENDIENTE** (sin QA); depende del módulo Inventario, PLANIFICADO. Lo implementado aplica el patrón (restricciones en la base y actualizaciones condicionadas) a Negocios y Productos, con pruebas de concurrencia ([§14.4](#144-pruebas-de-concurrencia)).

### 5.6. Mantenibilidad y Testabilidad (AC-06 · QA-03, QA-04)

- **Objetivo**: modificar y evolucionar un módulo sin afectar a otros (DA-06); verificar sus reglas sin infraestructura.
- **Escenarios**: (QA-03) un cambio de código no rompe las reglas de capas ni de módulos; (QA-04) las reglas se verifican sin base de datos ni HTTP y de punta a punta con ellos.
- **Métrica y umbral**: errores de lint 0; importaciones ilegales 0; funciones de Productos con complejidad ciclomática > 10 = 0; duplicación ≤ 3 %; cobertura de líneas ≥ 85 % (módulo) y ≥ 90 % (dominio + aplicación), ramas ≥ 80 % (dominio + aplicación); 100 % de pruebas aprobadas.
- **Método y herramienta**: ESLint (`no-restricted-imports`, `complexity`), jscpd, Jest Coverage.
- **Evidencia**: `reports/quality/maintainability/`, `reports/quality/coverage/`.
- **Estado**: **PASS** en todas las métricas (ver [§15](#15-medición-de-atributos-de-calidad)). Hallazgo real: `PoliticaAcceso.permitir` (Usuarios) tiene complejidad ciclomática 33; no incumple el umbral de Productos (se evalúa por módulo) pero es deuda reconocida ([§17](#17-escalabilidad-y-evolución)).

### 5.7. Trazabilidad (AC-07)

- **Objetivo**: registrar las operaciones relevantes y su responsable (DA-07, RF-97 a RF-101).
- **Qué exige RF-97 y qué existe**: RF-97 pide registrar las operaciones relevantes **sobre pedidos, pagos, inventario y entregas**; RF-98, el usuario responsable «cuando corresponda»; RF-99, la fecha y hora; RF-100, relacionar pedido, pago, inventario, movimiento y entrega; RF-101, que el Administrador consulte los registros. Hoy **solo existen eventos de seguridad** (`ACCESO_RECHAZADO`, `SESION_INICIADA`, `ROL_CAMBIADO`, etc.), con usuario, operación, motivo y fecha ([§10.9](#109-auditoría)); eso cubre RF-98 y RF-99 **para esos eventos**, no RF-97, RF-100 ni RF-101.
- **Estado**: **IMPLEMENTADO** (eventos de seguridad) · sin QA: **PENDIENTE**. La auditoría de operaciones de negocio es **PLANIFICADA**. No hay umbral ni métrica definidos; los eventos de seguridad se verifican con pruebas funcionales.

### 5.8. Usabilidad (AC-08)

- **Estado**: **PENDIENTE** (sin QA). No existe interfaz de usuario; solo se garantiza que mensajes de error y contratos son claros. No hay medición.

### 5.9. Interoperabilidad (QA-05)

- **Objetivo**: un cliente que sigue el contrato consume la API y recibe lo documentado.
- **Métrica y umbral**: pruebas de conformidad OpenAPI = 100 %; aserciones de la colección Postman = 100 %.
- **Método y herramienta**: OpenAPI + Jest + Ajv (rutas, métodos, códigos y esquemas, en ambos sentidos); Postman/newman (41 solicitudes).
- **Evidencia**: `reports/quality/summary/jest-resultados.json`, `reports/quality/interoperability/newman-resultados.json`.
- **Estado**: QA-05.1 **PASS** (12/12); QA-05.2 **PASS** (84/84). Este atributo no figura en `requisitos/04` (brecha documental registrada).

---

## 6. Drivers arquitectónicos

Los drivers son los requisitos, atributos y restricciones con influencia significativa sobre la arquitectura ([requisitos/05](../../requisitos/05-drivers-arquitectonicos.md)). Esta es la **matriz oficial** driver → requisito → atributo → decisión.

**Criterio.** La relación driver → ADR se toma de lo que **cada ADR declara** en su sección «Drivers arquitectónicos relacionados»: los ADR son la fuente primaria de qué decisión responde a qué driver, y su definición se contrasta con la del driver en `requisitos/05`. Se respeta la distinción de los propios ADR entre «responde principalmente» y «contribuye». **Una relación que ningún ADR declara no se incluye** (en la matriz figura «ninguna»). Las dos tablas del SDD anterior (§17.3 y §19.2) eran inconsistentes entre sí; sus relaciones eran compatibles con los ADR salvo una (DA-08 → ADR-007/ADR-008, que ningún ADR respalda) e incompletas, porque no distinguían entre «responde» y «contribuye».

| Driver | Prioridad | Requisitos | Atributo | ADR que responden principalmente | ADR que contribuyen | Estado de la respuesta |
|---|---|---|---|---|---|---|
| **DA-01** Escalabilidad | Alta | RNF-04 a RNF-06 | AC-02 | ADR-001 | ADR-002, ADR-005, ADR-009 | Modularidad IMPLEMENTADA; caché PLANIFICADA |
| **DA-02** Rendimiento | Alta | RNF-01 a RNF-03 | AC-01 (QA-01) | ADR-005 | ADR-001, ADR-002, ADR-003, ADR-007, ADR-008 | Caché PLANIFICADA; medición con k6: PASS (QA-01) |
| **DA-03** Seguridad | Muy alta | RF-04, RF-05, RNF-10 a RNF-14 | AC-04 (QA-02) | ADR-002, ADR-004, ADR-006, ADR-009 | ADR-007, ADR-008 | IMPLEMENTADA (Usuarios, Negocios, Productos); pagos PLANIFICADO |
| **DA-04** Disponibilidad | Alta | RNF-07 a RNF-09 | AC-03 (QA-06) | ADR-008 | ADR-001, ADR-004 | Manejo de errores y `GET /salud` IMPLEMENTADOS; recuperación (RNF-09) **PENDIENTE / DIFERIDO**; Delivery PLANIFICADO |
| **DA-05** Consistencia del inventario | Muy alta | RF-27 a RF-30, RNF-15 a RNF-18 | AC-05 | ADR-001, ADR-003, ADR-007 | ADR-004, ADR-005, ADR-009 | PLANIFICADA (Inventario, Pedidos) |
| **DA-06** Mantenibilidad | Muy alta | *(sin RNF propio)* | AC-06 (QA-03, QA-04) | ADR-001, ADR-002, ADR-004, ADR-007, ADR-008, ADR-009 | ADR-003, ADR-005, ADR-006 | IMPLEMENTADA y medida |
| **DA-07** Trazabilidad | Alta | RF-97 a RF-101 | AC-07 | ADR-008 | ADR-001, ADR-002, ADR-003, ADR-004, ADR-006, ADR-007, ADR-009 | Eventos de seguridad IMPLEMENTADOS (por ADR-006 y ADR-009); resto PLANIFICADO |
| **DA-08** Usabilidad | Alta | *(sin RNF propio)* | AC-08 | **ninguna** | **ninguna** | **PENDIENTE**: ningún ADR responde a este driver |

El detalle de cada driver (descripción, origen, influencia arquitectónica) está en `requisitos/05` (DA-01 a DA-05 desarrollados; DA-06 a DA-08 solo figuran en su tabla, complementado por lo que documenta este SDD en [§5](#5-atributos-de-calidad)).

---

## 7. Decisiones arquitectónicas

Cada decisión está registrada en un ADR (contexto, problema, decisión, justificación, consecuencias). "Aceptada" es una **decisión**; no implica que esté implementada.

| ADR | Decisión | Drivers (según el propio ADR) | Implementación |
|---|---|---|---|
| [ADR-001](../../arquitectura/decisiones/ADR-001-monolito-modular.md) | **Monolito Modular** como estilo principal | Principal: DA-01, DA-05, DA-06 · Contribuye: DA-02, DA-04, DA-07 | **IMPLEMENTADA** (4 de 12 módulos) |
| [ADR-002](../../arquitectura/decisiones/ADR-002-clean-architecture.md) | **Clean Architecture** (Presentación, Aplicación, Dominio, Infraestructura) | Principal: DA-06, DA-03 · Contribuye: DA-01, DA-02, DA-07 | **IMPLEMENTADA** en los 4 módulos, verificada por ESLint |
| [ADR-003](../../arquitectura/decisiones/ADR-003-consistencia-inventario.md) | Validación, actualización y movimiento de stock como unidad transaccional con control de concurrencia | Principal: DA-05 · Contribuye: DA-02, DA-06, DA-07 | PLANIFICADA (Inventario) |
| [ADR-004](../../arquitectura/decisiones/ADR-004-integracion-pagos.md) | Adaptador de pagos tras una interfaz interna; proveedor sin definir | Principal: DA-03, DA-06 · Contribuye: DA-04, DA-05, DA-07 | PLANIFICADA (Pagos) |
| [ADR-005](../../arquitectura/decisiones/ADR-005-estrategia-cache.md) | Caché **selectiva** (catálogo, productos, negocios; nunca el stock en compras) | Principal: DA-02 · Contribuye: DA-01, DA-05, DA-06 | PLANIFICADA; la gestión de Productos no usa caché |
| [ADR-006](../../arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md) | Autenticación + autorización por rol + **pertenencia del recurso**, verificada en el caso de uso | Principal: DA-03 · Contribuye: DA-06, DA-07 | **IMPLEMENTADA** (Usuarios, Negocios, Productos) |
| [ADR-007](../../arquitectura/decisiones/ADR-007-pedidos-multivendedor.md) | Pedido general y subpedidos por negocio | Principal: DA-05, DA-06 · Contribuye: DA-02, DA-03, DA-07 | PLANIFICADA (Pedidos) |
| [ADR-008](../../arquitectura/decisiones/ADR-008-delivery.md) | Entrega gestionada mediante repartidores | Principal: DA-04, DA-06, DA-07 · Contribuye: DA-02, DA-03 | PLANIFICADA (Delivery) |
| [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md) | Stack (TypeScript, NestJS, PostgreSQL, TypeORM), sesión en servidor, argon2id, pruebas con Jest y supertest | Principal: DA-06, DA-03 · Contribuye: DA-01, DA-05, DA-07 | **IMPLEMENTADA** |

### 7.1. Decisiones implementadas, con razonamiento

Para cada una: problema → alternativas → decisión → atributo favorecido → *trade-off*.

**ADR-001 Monolito Modular.** *Problema*: separar responsabilidades sin la complejidad operacional de una arquitectura distribuida y poder controlar operaciones que exigen consistencia. *Alternativas*: monolito sin módulos; microservicios. *Decisión*: una aplicación con módulos de responsabilidades definidas. *Favorece*: mantenibilidad, simplicidad de despliegue, consistencia transaccional (una sola base). *Costo*: un fallo de la aplicación afecta a todos los módulos y la separación exige disciplina — por eso se **verifica por herramienta**: la regla de ESLint obliga a importar otro módulo solo por su `index.ts`.

**ADR-002 Clean Architecture.** *Problema*: independizar las reglas de negocio de frameworks y de la base de datos. *Alternativas*: arquitectura por capas tradicional. *Decisión*: cuatro capas con dependencias hacia el interior e infraestructura que implementa los puertos. *Favorece*: mantenibilidad y testabilidad (dominio y casos de uso se prueban con dobles en memoria). *Costo*: más capas y archivos por funcionalidad (en Productos: puertos, adaptador hacia Negocios, DTO, entidad de persistencia además de la entidad de dominio).

**ADR-006 Autenticación y autorización.** *Problema*: un usuario autenticado no debe poder ejecutar cualquier operación ni tocar datos de otro negocio. *Decisión*: autenticación, rol y pertenencia, decididos por una **política de acceso reutilizable** que cada caso de uso consulta (las guardias HTTP son solo la primera barrera). *Favorece*: seguridad (RNF-11, RNF-13). *Costo*: cada caso de uso añade verificaciones y lecturas (dos por solicitud sobre un producto) y las pruebas se multiplican.

**ADR-009 Stack y sesión.** *Problema*: fijar las tecnologías que los ADR conceptuales dejaron abiertas. *Alternativas*: Java/Spring, C#/ASP.NET, Python/FastAPI; JWT en lugar de sesión en servidor. *Decisión*: NestJS + PostgreSQL + TypeORM; sesión en servidor con identificador opaco (cierre de sesión y cambios de rol inmediatos). *Costo*: cada solicitud autenticada consulta la sesión en la base de datos.

### 7.2. Decisiones de medición (no son ADR)

La elección de herramientas de medición y de los umbrales (k6, Jest Coverage, ESLint con `complexity`, jscpd, OpenAPI + Ajv, Postman, OWASP ZAP; y la **no incorporación** de SonarQube/SonarCloud) no cambia el estilo, los módulos ni las dependencias en tiempo de ejecución, por lo que no se registró como ADR. Está razonada en [spec 003 · research §13 a §15](../../specs/003-gestion-productos/research.md) y en [herramientas-y-medicion.md](../calidad/herramientas-y-medicion.md); ADR-009 la menciona sin alterarse.

### 7.3. Tácticas arquitectónicas

| Atributo | Táctica | Dónde se aplica | Estado |
|---|---|---|---|
| Rendimiento | Optimización de acceso a datos (índices, actualización de columnas modificadas) | `ProductoRepositorioTypeorm`, migraciones | IMPLEMENTADA |
| Rendimiento | Caché selectiva | Catálogo (ADR-005) | PLANIFICADA |
| Seguridad | Autenticación, autorización por rol, aislamiento entre negocios | `PoliticaAcceso`, guardias, casos de uso | IMPLEMENTADA |
| Disponibilidad | Manejo de errores (filtros de dominio y global) y comprobación de salud | `FiltroErroresProducto`, `FiltroExcepciones`, `SaludController` | IMPLEMENTADA |
| Disponibilidad | Recuperación ante fallos y copias de seguridad | — | **PENDIENTE / DIFERIDO** (RNF-09; se definirá antes del despliegue productivo) |
| Escalabilidad | Modularidad | Módulos con API pública (`index.ts`) | IMPLEMENTADA |
| Escalabilidad | Escalamiento progresivo, procesamiento asíncrono | — | PLANIFICADA |
| Consistencia | Control de concurrencia, operaciones transaccionales, validación de disponibilidad, registro de movimientos | Inventario / Pedidos (ADR-003) | PLANIFICADA; el principio se aplica ya a negocios y productos |
| Mantenibilidad | Separación de responsabilidades, bajo acoplamiento, alta cohesión, abstracción de infraestructura | Clean Architecture + reglas ESLint | IMPLEMENTADA |
| Trazabilidad | Registro de operaciones e identificación del responsable | Módulo Auditoría (eventos de seguridad) | IMPLEMENTADA solo para eventos de seguridad; operaciones de negocio PLANIFICADAS |

---

## 8. Arquitectura del sistema

### 8.1. Visión general

El Marketplace es **una única aplicación backend** (API REST sobre HTTP, cuerpos JSON) organizada como Monolito Modular, que persiste en **una sola base de datos PostgreSQL**. Cada módulo se organiza internamente con Clean Architecture. Hoy los clientes consumen la API directamente; la aplicación web/PWA es **PLANIFICADA**.

```text
CLIENTES HTTP ──► API BACKEND (Monolito Modular · NestJS)
 (web/PWA: PLANIFICADO)      │
                             ├── Usuarios ─┐
                             ├── Negocios ─┼─► Auditoría
                             ├── Productos ┘
                             └── (módulos PLANIFICADOS)
                             │
                             ▼
                        PostgreSQL (base única)
```

### 8.2. Estilo arquitectónico

El estilo principal es el **Monolito Modular** ([ADR-001](../../arquitectura/decisiones/ADR-001-monolito-modular.md); [estilo-arquitectonico.md](../../arquitectura/estilo-arquitectonico.md)). Se eligió porque permite desarrollar una solución integrada, con menor complejidad de despliegue y operación, y mantener organizadas las responsabilidades. La arquitectura puede evolucionar después si algún módulo requiere mayor independencia o capacidad (ver [§17](#17-escalabilidad-y-evolución)). No se adoptan microservicios, buses de mensajes ni otra infraestructura distribuida: no forman parte de la arquitectura real.

### 8.3. Monolito modular

Los módulos de ADR-001 y su estado real:

| Módulo (ADR-001) | Directorio | Estado |
|---|---|---|
| Usuarios y autenticación | `backend/src/modules/usuarios/` | IMPLEMENTADO |
| Negocios | `backend/src/modules/negocios/` | IMPLEMENTADO |
| Productos y catálogo | `backend/src/modules/productos/` (gestión) | IMPLEMENTADO (gestión); Catálogo (consulta) PLANIFICADO |
| Auditoría | `backend/src/modules/auditoria/` | IMPLEMENTADO (eventos de seguridad) |
| Inventario, Carrito, Pedidos, Pagos, Recojo, Delivery, Notificaciones, Administración | — | PLANIFICADO (no existen como directorio) |

Un módulo es a la vez un directorio de `src/modules/`, un módulo de NestJS y una unidad con **API pública**: su `index.ts` es lo único que otro módulo puede importar. Fuera de `modules/` existe código transversal (`src/compartido/`: configuración HTTP, filtro global de errores y `GET /salud`; `src/config/`; `src/infraestructura/`).

### 8.4. Clean Architecture

[ADR-002](../../arquitectura/decisiones/ADR-002-clean-architecture.md) organiza cada módulo en cuatro capas con dependencias hacia el interior; la Infraestructura depende del núcleo porque **implementa sus interfaces** (inversión de dependencias). Diagrama: [06-clean-architecture.md](../../arquitectura/diagramas/06-clean-architecture.md).

```text
PRESENTACIÓN ──► APLICACIÓN ──► DOMINIO
                     ▲             ▲
                     └─ INFRAESTRUCTURA (implementa los puertos)
```

Es complementaria al monolito: el monolito divide por funcionalidad; Clean Architecture ordena dentro de cada módulo.

### 8.5. Capas

| Capa | Contenido en el código (ejemplo: Productos) | Regla verificada por ESLint |
|---|---|---|
| **Presentación** (`presentacion/`) | Controlador REST, DTO con lista blanca de campos, filtro de errores de dominio, guardias (en Usuarios) | Solo importa de otros módulos por su `index.ts` |
| **Aplicación** (`aplicacion/`) | Casos de uso (`RegistrarProducto`, `ConsultarProducto`, `ActualizarProducto`, `CambiarEstadoProducto`, `CambiarPublicacionProducto`), auxiliares de acceso y **puertos** (`ProductoRepositorio`, `NegocioDelActor`, `Reloj`) | No importa Infraestructura ni Presentación |
| **Dominio** (`dominio/`) | Entidad `Producto`, valor `Precio`, `CategoriaProducto`, `EstadoProducto`, errores | No importa NestJS, TypeORM, pg ni argon2, ni capas externas |
| **Infraestructura** (`infraestructura/`) | `ProductoRepositorioTypeorm`, `ProductoEntidad`, `NegocioDelActorNegocios`, `RelojSistema` | Solo importa de otros módulos por su `index.ts` |

El cableado (`<modulo>.module.ts`) es el único lugar donde la aplicación conoce las implementaciones concretas. Resultado medido: 0 importaciones ilegales ([§15](#15-medición-de-atributos-de-calidad), QA-03.2).

### 8.6. Dependencias entre módulos

Derivadas del código (imports entre `src/modules/*`), todas por `index.ts` y **sin ciclos**:

```mermaid
flowchart LR
    productos["Productos"] --> negocios["Negocios"]
    productos --> usuarios["Usuarios"]
    productos --> auditoria["Auditoría"]
    negocios --> usuarios
    negocios --> auditoria
    usuarios --> auditoria
```

| Módulo | Depende de | Qué toma de su API pública |
|---|---|---|
| Usuarios | Auditoría | Puerto `RegistroEventosSeguridad` |
| Negocios | Usuarios, Auditoría | `PoliticaAcceso`, `Actor`, `Rol`, guardias; puerto de auditoría |
| Productos | Usuarios, Negocios, Auditoría | Ídem, más `ObtenerNegocioDelResponsable` (Negocios) |

Productos **no lee la tabla `negocios`**: obtiene el negocio del actor mediante el caso de uso de solo lectura que Negocios exporta, a través de un puerto propio (`NegocioDelActor`) con un adaptador en Infraestructura. Las claves entre módulos (`negocios.responsable_id`, `productos.negocio_id`) son identificadores **sin clave foránea**, para no acoplar los esquemas.

### 8.7. Comunicación entre componentes

- **Cliente → API**: HTTP, JSON, REST; autenticación por cookie `HttpOnly`. Contrato en [openapi.yaml](../api/openapi.yaml).
- **Entre módulos**: llamadas síncronas en el mismo proceso, por inyección de dependencias y solo mediante la API pública (`index.ts`). No hay mensajería ni eventos asíncronos.
- **Capa de aplicación → infraestructura**: a través de puertos (interfaces).
- **Módulos → base de datos**: TypeORM, cada módulo sobre sus propias tablas.
- **Auditoría**: los módulos registran eventos mediante el puerto `RegistroEventosSeguridad`.

---

## 9. Diseño arquitectónico

Los diagramas viven en [arquitectura/diagramas/](../../arquitectura/diagramas/README.md) (Mermaid, con C4 expresado como diagramas de flujo). Distinguen lo implementado de lo planificado y usan una **nomenclatura única** (glosario en su README). La prueba `backend/tests/unit/documentacion/diagramas.spec.ts` compara su contenido con el código (módulos, componentes de Productos, rutas frente a OpenAPI) y valida la estructura sintáctica de Mermaid; **no renderiza** los diagramas.

| Vista | Diagrama | Estado |
|---|---|---|
| Contexto (C4 nivel 1) | [01-diagrama-contexto.md](../../arquitectura/diagramas/01-diagrama-contexto.md) | Vigente (lo no implementado figura PLANIFICADO) |
| Contenedores (C4 nivel 2) | [02-diagrama-contenedores.md](../../arquitectura/diagramas/02-diagrama-contenedores.md) | Vigente |
| Componentes de Productos (C4 nivel 3) | [07-componentes-productos.md](../../arquitectura/diagramas/07-componentes-productos.md) | Implementado |
| Componentes de Pedidos, Inventario y Delivery | [03](../../arquitectura/diagramas/03-diagrama-componentes-pedidos.md), [04](../../arquitectura/diagramas/04-diagrama-componentes-inventario.md), [05](../../arquitectura/diagramas/05-diagrama-componentes-delivery.md) | **PLANIFICADO** (diseño conceptual; sin código) |
| Estructura interna (Clean Architecture) | [06-clean-architecture.md](../../arquitectura/diagramas/06-clean-architecture.md) | Vigente |
| Secuencia: registrar un producto | [08-secuencia-registro-producto.md](../../arquitectura/diagramas/08-secuencia-registro-producto.md) | Vigente |
| Seguridad: 401 frente a 403 | [09-flujo-seguridad.md](../../arquitectura/diagramas/09-flujo-seguridad.md) | Vigente |
| Pruebas, medición y evidencia (calidad) | [10-flujo-pruebas-y-calidad.md](../../arquitectura/diagramas/10-flujo-pruebas-y-calidad.md) | Vigente |

No existen diagramas de componentes de Usuarios, Negocios ni Auditoría (su estructura sigue el mismo patrón de capas de [06](../../arquitectura/diagramas/06-clean-architecture.md) y [07](../../arquitectura/diagramas/07-componentes-productos.md)); no se inventaron.

---

## 10. Diseño de módulos

Cada módulo implementado tiene una especificación completa (`spec`, `plan`, `research`, `data-model`, `contracts`, `quickstart`, `tasks`) en `specs/`; aquí se resume y se enlaza. Las cifras de pruebas y cobertura provienen de la ejecución del 2026-11-05 (`reports/quality/`).

### 10.1. Usuarios

**Estado: IMPLEMENTADO** · `backend/src/modules/usuarios/` · [spec 001](../../specs/001-usuarios-autenticacion-roles/spec.md) · [contrato](../../specs/001-usuarios-autenticacion-roles/contracts/usuarios-api.md)

- **Propósito**: gestionar usuarios y los mecanismos de autenticación y autorización de toda la plataforma.
- **Responsabilidades**: registro, autenticación y sesiones, roles, perfil y la **política de acceso reutilizable** que los demás módulos consultan.
- **Registro** (`POST /auth/registro`): el usuario nace con rol `CLIENTE`; el rol nunca proviene del registro público. Correo único y normalizado; contraseña de 8 a 128 caracteres.
- **Autenticación** (`POST /auth/sesion`, `DELETE /auth/sesion`): credenciales protegidas con argon2id; respuesta idéntica para credenciales incorrectas y acceso bloqueado (no revela si el usuario existe). Tras varios intentos fallidos consecutivos se bloquea temporalmente el acceso (valores por defecto: 5 intentos, 15 minutos; configurables).
- **Sesiones**: sesión en servidor con identificador opaco (se almacena solo su huella) en cookie `HttpOnly`, `SameSite=Lax` y `Secure` fuera del entorno local; vence a los 30 minutos de inactividad (configurable) y se renueva con el uso; cada inicio crea una sesión independiente.
- **Roles** (`PUT /usuarios/{id}/rol`, solo Administrador): `CLIENTE`, `NEGOCIO_VENDEDOR`, `REPARTIDOR`, `ADMINISTRADOR`. Un Administrador no cambia su propio rol y siempre debe existir al menos uno; el primer Administrador se crea con `npm run admin:crear`. El rol se lee en cada solicitud: un cambio rige desde la siguiente.
- **Perfil** (`GET`/`PATCH /usuarios/yo`): solo el propio; correo y rol no son editables ahí.
- **Autorización**: `PoliticaAcceso.permitir(actor, operación, recurso)` decide por rol y pertenencia y devuelve el motivo de rechazo (`SIN_SESION`, `ROL`, `PERTENENCIA`). Incluye operaciones propias (sesión, perfil, rol) y las de Negocios y Productos ([§13.2](#132-autorización)).
- **Auditoría**: emite eventos de seguridad (ver [§10.9](#109-auditoría)).
- **Persistencia**: tablas `usuarios` (correo único, restricción de rol), `sesiones` e `intentos_acceso`; migraciones 1730000000002 y 1730000000003.
- **Pruebas**: unitarias 186 (7 suites); integración 55 (7 suites); concurrencia (registro simultáneo con el mismo correo, intentos de acceso simultáneos, cambio de rol simultáneo entre dos Administradores). Cobertura de líneas: 97,56 %.
- **ADR relacionados**: ADR-001, ADR-002, ADR-006, ADR-009.

### 10.2. Negocios

**Estado: IMPLEMENTADO** · `backend/src/modules/negocios/` · [spec 002](../../specs/002-gestion-negocios/spec.md) · [contrato](../../specs/002-gestion-negocios/contracts/negocios-api.md)

- **Propósito**: administrar los negocios y ser el **dueño de la relación usuario–negocio**, que expone a otros módulos solo por su contrato público (`ObtenerNegocioDelResponsable`).
- **Registro** (`POST /negocios`): solo un usuario `NEGOCIO_VENDEDOR`; **un negocio por usuario** (restricción de unicidad en la base, resuelve el registro concurrente); nace `ACTIVO`; el nombre es el único dato obligatorio.
- **Consulta** (`GET /negocios/{id}`): información pública para **cualquier usuario autenticado**, incluido su estado (un negocio desactivado sigue siendo consultable); nunca incluye datos del responsable. Inexistente o con identificador inválido: 404.
- **Actualización** (`PATCH /negocios/{id}`): solo el responsable; actualización parcial (solo los campos enviados).
- **Ubicación** (`PUT /negocios/{id}/ubicacion`): dirección en texto, opcional, hasta 300 caracteres.
- **Activación/desactivación** (`PUT /negocios/{id}/estado`): idempotente (pedir el estado actual no falla ni cambia nada).
- **Aislamiento entre negocios**: la política de acceso rechaza con `PERTENENCIA` la operación sobre un negocio ajeno; un negocio inexistente se rechaza igual que uno ajeno (403), sin revelar su existencia.
- **Persistencia**: tabla `negocios` con `responsable_id` único y **sin clave foránea**; restricción de valores de `estado`; migración 1730000000004.
- **Concurrencia**: unicidad del responsable ante registros simultáneos; actualización que persiste solo las columnas modificadas (ediciones simultáneas de campos distintos se conservan); estado fijado con una sentencia condicionada al valor actual.
- **Pruebas**: unitarias 87 (6 suites); integración 81 (7 suites); concurrencia (registro, actualización y estado simultáneos). Cobertura de líneas: 99,01 %.
- **ADR relacionados**: ADR-001, ADR-002, ADR-006.

### 10.3. Productos

**Estado: IMPLEMENTADO** (gestión; tareas T001–T050 de la [spec 003](../../specs/003-gestion-productos/spec.md) completadas). Todas las mediciones de calidad con QA definido tienen evidencia (k6 y OWASP ZAP se ejecutaron el 2026-11-18); T074 (consolidación) está cerrada; siguen abiertas en `tasks.md` T051 y T075 porque falta la medición manual de SC-001 (tiempo de una persona, no sustituible por la latencia de k6). La consulta del catálogo por los Clientes es el módulo **Catálogo**, PLANIFICADO.

`backend/src/modules/productos/` · [contrato](../../specs/003-gestion-productos/contracts/productos-api.md) · [diagrama de componentes](../../arquitectura/diagramas/07-componentes-productos.md)

- **Alcance**: ciclo de vida del producto desde el punto de vista del negocio. No incluye consulta por Clientes, búsqueda, stock, carrito, administración de productos ni gestión de categorías.
- **Responsabilidades y operaciones**: `POST /productos` (registrar), `GET /productos/{id}` (consulta de gestión del propio producto), `PATCH /productos/{id}` (información, categoría y precio), `PUT /productos/{id}/estado` (activar/desactivar), `PUT /productos/{id}/publicacion` (publicar/despublicar).
- **Relación con Negocios**: el producto pertenece al negocio **de la sesión** (nunca se recibe como entrada); un producto ajeno, inexistente o con identificador inválido se rechaza igual (403). Un negocio desactivado puede seguir gestionando sus productos.
- **Categorías**: una por producto, tomada de una **lista predefinida** (`ALIMENTOS`, `BEBIDAS`, `ROPA_Y_CALZADO`, `ELECTRONICA`, `HOGAR`, `SALUD_Y_BELLEZA`, `LIBROS_Y_PAPELERIA`, `JUGUETES`, `MASCOTAS`, `OTROS`), constante del dominio **sin tabla ni endpoint**; su gestión está fuera de alcance. La base no restringe el valor, de modo que un cambio futuro de la lista no invalida productos existentes.
- **Precio**: opcional al registrar; mayor que cero, hasta 2 decimales y máximo 999 999,99; valor `Precio` en centavos, `numeric(8,2)` en la base y **cadena decimal** (`"12.50"`) en la API para evitar errores de coma flotante.
- **Estado y publicación**: dos estados **independientes** (decisión D-1): actividad `ACTIVO`/`DESACTIVADO` y publicación publicado/no publicado. Un producto nace activo y no publicado. **Publicar exige precio** (D-2) y no se puede quitar el precio a un producto publicado; la regla vive en el dominio y la protege además una restricción de la base ante solicitudes simultáneas.
- **Persistencia**: tabla `productos` con `negocio_id` sin clave foránea e índice, y tres restricciones `CHECK` (rango del precio, valores de estado, «publicado exige precio»); migración 1730000000005.
- **Pruebas**: unitarias 154 (7 suites); integración 114 (8 suites); concurrencia (actualización, estado, publicar frente a quitar precio). Cobertura de líneas: 99,09 % (dominio + aplicación 100 %).
- **ADR relacionados**: ADR-001, ADR-002, ADR-006, ADR-009; ADR-005 (caché) **no aplica** a la gestión.

### 10.4. Pedidos

**Estado: PLANIFICADO** (sin código ni especificación de funcionalidad). Base: [ADR-007](../../arquitectura/decisiones/ADR-007-pedidos-multivendedor.md), RF-40 a RF-53, [diagrama conceptual](../../arquitectura/diagramas/03-diagrama-componentes-pedidos.md).

Un pedido general (asociado al cliente) se divide en **subpedidos**, uno por negocio, que solo contienen productos de ese negocio; el pedido refleja el avance de sus subpedidos y depende del pago aprobado. Coordinará Carrito, Inventario (ADR-003) y Pagos. Aspectos aún sin definir (estados, cancelación, entrega por pedido o por subpedido): [requisitos/03 §3.15](../../requisitos/03-requisitos-funcionales.md).

### 10.5. Inventario

**Estado: PLANIFICADO.** Base: [ADR-003](../../arquitectura/decisiones/ADR-003-consistencia-inventario.md), RF-24 a RF-30, [diagrama conceptual](../../arquitectura/diagramas/04-diagrama-componentes-inventario.md).

Consultará y actualizará el stock, validará la disponibilidad y registrará movimientos como una **unidad transaccional** con control de concurrencia para impedir la sobreventa. El producto no tiene stock en la funcionalidad 003 (el stock pertenece a este módulo).

### 10.6. Pagos

**Estado: PLANIFICADO.** Base: [ADR-004](../../arquitectura/decisiones/ADR-004-integracion-pagos.md), RF-54 a RF-64, RNF-14.

Caso de uso «procesar pago» → interfaz de pago → **adaptador** → proveedor externo (no elegido). Un pago no se considera aprobado ante un error de comunicación con el servicio.

### 10.7. Delivery

**Estado: PLANIFICADO.** Base: [ADR-008](../../arquitectura/decisiones/ADR-008-delivery.md), RF-72 a RF-83, [diagrama conceptual](../../arquitectura/diagramas/05-diagrama-componentes-delivery.md). El rol `REPARTIDOR` ya existe en Usuarios.

Entregas asignadas a repartidores (pedido → preparación → listo para entrega → asignación → en entrega → entregado). La asignación del repartidor y la relación entrega–subpedido están **sin definir** ([requisitos/03 §3.15](../../requisitos/03-requisitos-funcionales.md)).

### 10.8. Administración

**Estado: PLANIFICADO.** Base: RF-90 a RF-96. **Ya implementado dentro de Usuarios**: asignación y cambio de roles (RF-93, `PUT /usuarios/{id}/rol`) y el control de acceso exclusivo del Administrador (RF-96, en lo que respecta a ese endpoint). Pendientes: consultar negocios, usuarios, pedidos y entregas (RF-90, RF-92, RF-94, RF-95) y activar o desactivar negocios por el Administrador (RF-91, que la funcionalidad 002 dejó explícitamente fuera de alcance).

### 10.9. Auditoría

**Estado: IMPLEMENTADO — solo eventos de seguridad.** La auditoría de operaciones de negocio es PLANIFICADA. `backend/src/modules/auditoria/`.

Puerto `RegistroEventosSeguridad` implementado sobre la tabla `eventos_seguridad` (índices por fecha y usuario). El evento es genérico (`tipo`, `usuarioId`, `ocurridoEn`, `detalle`): Auditoría **no interpreta los tipos**, que define el módulo emisor. Hoy los define Usuarios y los emiten Usuarios, Negocios y Productos: `USUARIO_REGISTRADO`, `SESION_INICIADA`, `SESION_CERRADA`, `ACCESO_RECHAZADO` (con operación y motivo), `BLOQUEO_TEMPORAL`, `ROL_CAMBIADO`, `PERFIL_ACTUALIZADO`. Cada evento lleva usuario (si existe), fecha y hora y un detalle sin contraseñas ni identificadores completos de sesión.

**Frente a RF-97 a RF-101** (requisitos sin modificar):

| Requisito | Qué exige | Situación |
|---|---|---|
| RF-97 | Registrar operaciones relevantes sobre pedidos, pagos, inventario y entregas | **PLANIFICADO**: no existen esos módulos; hoy solo se registran eventos de seguridad |
| RF-98 | Registrar el usuario responsable cuando corresponda | Cubierto **para los eventos de seguridad** |
| RF-99 | Registrar fecha y hora | Cubierto **para los eventos de seguridad** |
| RF-100 | Relacionar pedido, pago, inventario, movimiento y entrega | **PLANIFICADO** |
| RF-101 | Consulta de los registros por el Administrador | **PLANIFICADO**: Auditoría no expone ningún endpoint |

**Módulos futuros que deberán integrarse con Auditoría**: Pedidos, Pagos, Inventario y Delivery (RF-97, RF-100) y Administración (RF-101, consulta). El puerto actual lleva «seguridad» en su nombre y su tabla; si se reutiliza para operaciones de negocio o se crea un puerto de auditoría de operaciones es una **decisión de diseño pendiente**, a tomar antes de implementar el primero de esos módulos.

### 10.10. Catálogo, Carrito, Recojo y Notificaciones

**Estado: PLANIFICADO.** Previstos por ADR-001 y [requisitos/03](../../requisitos/03-requisitos-funcionales.md).

- **Catálogo** (RF-18 a RF-23): consulta de catálogos, búsqueda, filtrado por categoría, detalle y disponibilidad. Es la parte de consulta de «Productos y catálogo»; podrá usar la caché de ADR-005.
- **Carrito** (RF-31 a RF-39): agregar, modificar, eliminar y consultar; conserva el negocio de cada producto y puede contener productos de varios negocios; validará que el producto esté publicado y activo (RF-32).
- **Recojo** (RF-65 a RF-71): PLANIFICADO, sin ADR propio.
- **Notificaciones** (RF-84 a RF-89): PLANIFICADO. No existe ADR ni proveedor ni canal definidos; **antes de su implementación deberá existir una decisión arquitectónica específica** (ADR). No se ha creado.

---

## 11. Persistencia y gestión de datos

### 11.1. Base de datos

**PostgreSQL**, base única compartida por los módulos del monolito ([ADR-001](../../arquitectura/decisiones/ADR-001-monolito-modular.md), [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md)), con acceso por TypeORM desde la capa de Infraestructura; las reglas de negocio no dependen del mecanismo de almacenamiento. Las bases deben estar en codificación UTF-8.

### 11.2. Modelo de datos

Cada módulo es dueño de sus tablas. El modelo conceptual de cada uno está en su `data-model.md`.

| Tabla | Módulo | Claves y restricciones relevantes |
|---|---|---|
| `usuarios` | Usuarios | Correo único; restricción de valores de `rol` |
| `sesiones` | Usuarios | Identificador opaco (se guarda su huella); índice por usuario |
| `intentos_acceso` | Usuarios | Contador de fallos y bloqueo por correo |
| `eventos_seguridad` | Auditoría | Índices por fecha y por usuario |
| `negocios` | Negocios | `responsable_id` único (un negocio por usuario), **sin FK**; restricción de `estado` |
| `productos` | Productos | `negocio_id` **sin FK** con índice; `CHECK` de precio, de estado y «publicado exige precio» |

Las tablas de **Inventario, Pedidos, Pagos, Entregas y demás** son PLANIFICADAS: no existen migraciones para ellas.

### 11.3. Consistencia

La consistencia se garantiza **en la base**, no solo en la aplicación: unicidad (correo, responsable del negocio), restricciones `CHECK` (roles, estados, rango del precio, invariante «publicado exige precio») y ausencia de claves foráneas entre módulos para no acoplar los esquemas (la integridad se sostiene por el flujo: el identificador sale de una sesión validada). La consistencia de **inventario** (ADR-003, DA-05) es PLANIFICADA.

### 11.4. Concurrencia

Mecanismos aplicados (los mismos que exigirá Inventario): restricciones de unicidad que deciden registros simultáneos; actualizaciones que persisten **solo las columnas modificadas** (ediciones de campos distintos no se pisan; sobre el mismo campo prevalece la última); cambios de estado y de publicación mediante `UPDATE … WHERE valor <> nuevo`, que no dependen de una lectura previa y no cambian la fecha si el valor no cambia; restricciones `CHECK` que impiden estados inválidos aunque dos solicitudes compitan; y bloqueo de fila para los intentos de acceso. Las pruebas de concurrencia están en [§14.4](#144-pruebas-de-concurrencia).

### 11.5. Migraciones

TypeORM, versionadas en `backend/migrations/` y aplicadas con `npm run migration:run` (`migration:revert` las revierte):

| Migración | Contenido |
|---|---|
| 1730000000001-CrearEventosSeguridad | `eventos_seguridad` |
| 1730000000002-CrearUsuarios | `usuarios` |
| 1730000000003-CrearSesionesEIntentosAcceso | `sesiones`, `intentos_acceso` |
| 1730000000004-CrearNegocios | `negocios` |
| 1730000000005-CrearProductos | `productos` |

### 11.6. Respaldos y recuperación

**PENDIENTE / DIFERIDO.** RNF-09 (mecanismos de recuperación ante fallos que afecten información o servicios críticos) y la táctica de copias de seguridad del [§7.3](#73-tácticas-arquitectónicas) **no tienen implementación ni procedimiento documentado**. Se definirán **antes del despliegue productivo**; hasta entonces no se fijan RPO ni RTO ni se diseña una estrategia de respaldo. El PostgreSQL local de desarrollo (`npm run bd:local`, datos en `backend/.pgdata`) es desechable y **no** es un entorno con respaldo.

---

## 12. Integraciones externas

| Integración | Estado | Respaldo |
|---|---|---|
| **Existentes** | **Ninguna.** La aplicación no se comunica hoy con ningún sistema externo (PostgreSQL es el almacenamiento propio, no una integración). | — |
| Proveedor externo de pagos | **Prevista** (PLANIFICADA) | [ADR-004](../../arquitectura/decisiones/ADR-004-integracion-pagos.md): adaptador tras una interfaz interna; proveedor sin elegir; RF-54 a RF-64 |
| Servicio externo de notificaciones | **Prevista** (PLANIFICADA) | RF-84 a RF-89. **Sin ADR**: antes de implementarla deberá existir una decisión arquitectónica específica; el proveedor y los canales no están definidos (ADR-009 no los fija) |
| Múltiples empresas de transporte | **Futura / fuera de alcance inicial** | [§1.2](#12-alcance) |
| Caché selectiva | **Prevista** (componente propio, no un servicio externo) | [ADR-005](../../arquitectura/decisiones/ADR-005-estrategia-cache.md) |

Principio común: la lógica de negocio dependerá de una **interfaz interna** y un **adaptador** de infraestructura por proveedor, de modo que un fallo o cambio externo no se propague (riesgo R-03, [§17.3](#173-riesgos-y-compromisos-arquitectónicos)). Las herramientas de verificación (k6, OWASP ZAP, newman) no son integraciones del sistema.

---

## 13. Seguridad

La seguridad es el principal driver del Marketplace (DA-03, prioridad muy alta): la plataforma aloja a varios negocios que comparten la misma base y ninguno debe acceder a lo de otro. Decisión base: [ADR-006](../../arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md), concretada técnicamente en [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md). Diagrama de la decisión: [09-flujo-seguridad.md](../../arquitectura/diagramas/09-flujo-seguridad.md).

### 13.1. Autenticación

Identificador de acceso: correo único y normalizado. Las contraseñas se almacenan solo como hash **argon2id** con sal por usuario, detrás de un puerto (el dominio no conoce la biblioteca). El inicio de sesión responde **igual** ante credenciales incorrectas y acceso bloqueado, y tanto para correos registrados como no registrados, para no revelar si el usuario existe. Cada inicio crea una sesión nueva e independiente. Toda ruta no pública exige una sesión válida (`GuardiaAutenticacion`).

### 13.2. Autorización

La decisión la toma `PoliticaAcceso` (módulo Usuarios), que cada caso de uso consulta; las guardias HTTP son solo la **primera barrera** (defensa en profundidad, ADR-006). Reglas vigentes:

| Operación | Rol permitido | Pertenencia |
|---|---|---|
| Cerrar sesión; consultar o modificar el perfil | Cualquier rol autenticado | Solo lo propio |
| Cambiar el rol de un usuario | `ADMINISTRADOR` | No sobre sí mismo |
| Registrar negocio | `NEGOCIO_VENDEDOR` | — (un negocio por usuario) |
| Actualizar un negocio, su ubicación o su estado | `NEGOCIO_VENDEDOR` | El negocio es el del actor |
| Consultar un negocio | Cualquier rol autenticado | Ninguna (información pública, solo lectura) |
| Registrar un producto | `NEGOCIO_VENDEDOR` | El actor tiene negocio |
| Consultar, actualizar, activar/desactivar, publicar/despublicar un producto | `NEGOCIO_VENDEDOR` | El producto es del negocio del actor |

Respuestas: **401** sin sesión válida («¿quién eres?»); **403** por rol o pertenencia («no puedes»); **400** por datos inválidos o campos no declarados. Un recurso ajeno, **inexistente** o con identificador inválido responde **403** (nunca 404) para no revelar qué identificadores existen; la consulta pública de un negocio inexistente es la excepción (404) porque es información pública.

### 13.3. Sesiones

Sesión en servidor con identificador opaco de alta entropía; solo se guarda su huella. Cookie `HttpOnly`, `SameSite=Lax` y `Secure` fuera del entorno local. Vence tras 30 minutos de inactividad (configurable) y se renueva con el uso; cerrarla o vencerla la invalida de inmediato. El **rol no se copia a la sesión**: se lee en cada solicitud, por lo que un cambio de rol rige desde la siguiente.

### 13.4. Protección de datos

- Contraseñas y hashes nunca se devuelven ni se registran; los eventos de seguridad no incluyen contraseñas ni identificadores completos de sesión.
- Las respuestas de Negocios y Productos **no incluyen datos del usuario responsable** (credenciales, correo, rol); `negocioId` es el identificador público del negocio. Está cubierto por pruebas de integración.
- Los datos de pago y de compra (RNF-14) son **PLANIFICADOS**: no existen aún.

### 13.5. Auditoría

Cada rechazo por falta de sesión, de rol o de pertenencia genera un evento `ACCESO_RECHAZADO` con usuario (si existe), operación, motivo y fecha y hora; además se registran altas, inicios y cierres de sesión, bloqueos, cambios de rol y de perfil ([§10.9](#109-auditoría)). Pruebas: `tests/integration/*/eventos-seguridad.e2e-spec.ts` (en Productos, 15 rechazos → 15 eventos: 5 `SIN_SESION`, 5 `ROL`, 5 `PERTENENCIA`).

### 13.6. Comunicación segura

Fuera del entorno local (`ENTORNO` distinto de `local`) la aplicación **rechaza las solicitudes que no lleguen por HTTPS** (RNF-12). Solo se confía en `X-Forwarded-Proto` si se declara `CONFIANZA_PROXY=true`, para que un cliente no pueda falsificarla. Se aplican las cabeceras de seguridad de `helmet`. La terminación TLS en sí la aporta el entorno de despliegue (no definido, [§16.5](#165-producción)).

### 13.7. Protección frente a ataques relevantes

| Amenaza | Mitigación | Verificación | Estado |
|---|---|---|---|
| Fuerza bruta de credenciales | Bloqueo temporal tras intentos fallidos, con contador atómico por correo | `bloqueo-concurrente.spec.ts` y pruebas de sesión | IMPLEMENTADO |
| Enumeración de usuarios y de recursos | Respuesta uniforme de inicio de sesión; 403 uniforme para recurso ajeno e inexistente | Pruebas de integración (cuerpos idénticos) | IMPLEMENTADO |
| Acceso a datos de otro negocio (IDOR) | Pertenencia verificada en el caso de uso; el negocio del producto sale de la sesión | 116 pruebas de rechazo con dos negocios reales | IMPLEMENTADO |
| Asignación masiva de campos (*mass assignment*) | DTO con lista blanca (`forbidNonWhitelisted`): `negocioId`, `estado`, `publicado` no se aceptan como entrada | Pruebas de integración (400) | IMPLEMENTADO |
| Escalada de privilegios | Rol solo asignable por un Administrador; el registro público siempre crea `CLIENTE` | Pruebas de roles | IMPLEMENTADO |
| Inyección SQL | Acceso mediante TypeORM con consultas parametrizadas | Por diseño; ZAP sin alertas de riesgo Alto (análisis básico sin sesión) | IMPLEMENTADO |
| Intercepción de tráfico | HTTPS obligatorio fuera de local; cookie `Secure` | Prueba de seguridad de transporte | IMPLEMENTADO |
| Vulnerabilidades visibles desde fuera (cabeceras, errores) | `helmet`; mensajes de error sin datos internos | **OWASP ZAP** | **PASS** (0 alertas de riesgo Alto, QA-02.2) |
| CSRF | Cookie `SameSite=Lax`; no hay token anti-CSRF | — | Mitigación parcial; reevaluar al construir el cliente web (PLANIFICADO) |
| Abuso por volumen (limitación de tasa) | Solo el bloqueo del inicio de sesión | — | **PENDIENTE** (sin definir) |

---

## 14. Estrategia de pruebas y validación

**Prueba** comprueba que el comportamiento es correcto; **validación**, que la solución satisface el requisito o el escenario; **medición**, que se obtiene un valor cuantitativo ([docs/calidad/atributos-de-calidad.md](../calidad/atributos-de-calidad.md)). Las pruebas se escribieron antes de la implementación (Principio VIII de la constitución del proyecto). Resultados de la ejecución del 2026-11-05: **802/802 pruebas aprobadas en 56 suites** (`reports/quality/summary/jest-resultados.json`).

| Nivel | Herramienta | Suites | Pruebas |
|---|---|---|---|
| Unitarias | Jest | 22 | 511 (usuarios 186, negocios 87, productos 154, compartido 2 y documentación 82) |
| Integración / API | Jest + supertest + PostgreSQL | 25 | 268 (usuarios 55, negocios 81, productos 114, contrato OpenAPI 12, salud 2, base fundacional 4) |
| Concurrencia | Jest + supertest + PostgreSQL | 9 | 23 |
| Externa de API | Postman (newman) | 1 colección | 84 aserciones en 41 solicitudes |

### 14.1. Pruebas unitarias

**Jest** (`npm run test:unit`, no requiere base de datos). Verifican el **dominio** (`Producto`, `Precio`, `Negocio`, `Usuario`, `Sesion`, `PoliticaAcceso`…) y los **casos de uso** con puertos simulados en memoria, incluidos los casos negativos de rol y pertenencia y los eventos de seguridad. La carpeta `tests/unit/documentacion/` contiene la prueba que contrasta los diagramas con el código y valida la sintaxis de Mermaid.

### 14.2. Pruebas de integración

**Jest + supertest contra PostgreSQL real** (`npm run test:integration`, `--runInBand`; base `marketplace_pruebas` que se limpia en cada prueba). Prueban la API completa (guardias, DTO, filtros, casos de uso, repositorios y restricciones de la base) con **dos negocios reales** para el aislamiento. Incluyen: repositorios y restricciones `CHECK`, eventos de seguridad, cambio de rol y negocio desactivado, `GET /salud` y la conformidad del contrato OpenAPI.

### 14.3. Pruebas E2E

No existe interfaz de usuario, por lo que **no hay E2E de interfaz**. El equivalente de extremo a extremo de la API es la suite de integración anterior (HTTP → caso de uso → PostgreSQL) y la colección **Postman** ([docs/api/postman/](../api/postman/marketplace-productos.postman_collection.json)), ejecutada con `newman` (`npm run calidad:postman`) contra el backend en marcha: 41 solicitudes, **84/84 aserciones**, cubriendo las cinco operaciones, errores 400, aislamiento entre negocios (403) y 401. La evidencia se guarda saneada (sin contraseñas ni cookies).

### 14.4. Pruebas de concurrencia

`npm run test:concurrency` (`tests/concurrency/`, 9 suites):

| Prueba | Qué comprueba |
|---|---|
| `registro-concurrente` | Dos registros simultáneos con el mismo correo (aunque difiera en mayúsculas o espacios) crean exactamente un usuario |
| `bloqueo-concurrente` | El límite de intentos de acceso no se evade con solicitudes simultáneas; los inicios correctos simultáneos no se bloquean entre sí |
| `cambio-rol-concurrente` | Dos Administradores que se quitan el rol a la vez: siempre queda al menos uno |
| `registro-negocio-concurrente` | Varias solicitudes del mismo usuario crean exactamente un negocio |
| `actualizacion-negocio-concurrente` / `actualizacion-producto-concurrente` | Ediciones simultáneas de campos distintos conservan ambos cambios; del mismo campo, queda uno válido; sin errores |
| `estado-negocio-concurrente` / `estado-producto-concurrente` | Activar y desactivar a la vez termina sin error con un estado válido y respuestas coherentes; repetir el estado no cambia la fecha |
| `publicar-frente-a-precio` | Publicar y quitar el precio a la vez **nunca** deja un producto publicado sin precio (lo garantiza la restricción de la base) |

### 14.5. Análisis estático y compilación

**ESLint** (`npm run lint`): calidad del código y **reglas de arquitectura** (capas y módulos, `no-restricted-imports`); la complejidad ciclomática (`complexity`) se mide con `npm run calidad:complejidad`. **Prettier** (`npm run format`) para el formato y **TypeScript** (`npm run build`, `tsc --noEmit`) para la compilación. Último resultado: 0 errores y 0 advertencias de ESLint, formato correcto y compilación sin errores.

### 14.6. Seguridad

Las pruebas de autorización (Jest + supertest) están ejecutadas (116/116 de rechazo, QA-02.1). El análisis dinámico con **OWASP ZAP** se ejecutó el 2026-11-18 (ZAP 2.17.0, imagen Docker oficial `ghcr.io/zaproxy/zaproxy:stable`; escaneo de `docs/api/openapi.yaml` con `zap-api-scan.py`, [quickstart §14](../../specs/003-gestion-productos/quickstart.md)): análisis básico **sin sesión** (cabeceras, rutas protegidas, errores) contra el backend local, con 17 URL importadas y 62 rastreadas. Resultado: **0 alertas de riesgo Alto, 0 Medio, 0 Bajo** y 3 informativas (riesgo 0); umbral de 0 alertas de riesgo Alto cumplido. Evidencia: `reports/quality/security/zap-reporte.json`. Estado: **PASS**. Limitación: no examina el comportamiento autenticado ni sustituye las pruebas de autorización de Jest.

### 14.7. Rendimiento

**k6** (`backend/tests/performance/productos.js`): **definido, configurado y ejecutado** el 2026-11-18 con la imagen Docker `grafana/k6:latest` (k6 v2.3.0), contra el backend compilado y PostgreSQL locales. Mide, sobre los **cinco endpoints reales de Productos**, requests, tiempo de respuesta (p50, p95, p99), throughput, tasa de error y usuarios virtuales. Escenario: cada VU actúa como un vendedor distinto y recorre registrar → consultar → actualizar → cambiar estado → publicar, con una rampa de 10 s, 30 s sostenidos y 5 s de bajada con 5 VU; los datos de preparación (usuarios, negocios) los crea el propio script. Umbrales: p50 < 200 ms, p95 < 500 ms, p99 < 1000 ms, throughput ≥ 10 req/s, errores < 1 %, solicitudes exitosas ≥ 99 %. Resultado: 160 iteraciones, 822 solicitudes, p50 14,21 ms, p95 168,57 ms, p99 464,36 ms, 17,23 req/s, 0 % de error y 1441 `checks` sin fallos; todos los umbrales cumplidos (las métricas globales incluyen las 22 solicitudes de preparación; filtradas por `escenario:productos` también cumplen). Evidencia: `reports/quality/performance/productos-resumen.json`. Estado: QA-01 y QA-06.2 **PASS**; valen para una máquina local y no dimensionan producción.

### 14.8. Cobertura

**Jest Coverage** (`npm run test:coverage`, resumen por módulo y capa con `npm run calidad:cobertura`). Umbrales definidos (spec 003, QA-04) **solo para Productos**: líneas ≥ 85 % del módulo y ≥ 90 % en dominio + aplicación; ramas ≥ 80 % en dominio + aplicación. No hay umbral definido para los demás módulos ni uno global. Resultado (2026-11-05): Productos 99,09 % de líneas (dominio + aplicación 100 %; ramas 96,23 %); Negocios 99,01 %; Usuarios 97,56 %; total del backend 98,21 % de líneas y 90,32 % de ramas (informativo).

---

## 15. Medición de atributos de calidad

Fuente única de los resultados: [reports/quality/summary/resumen-calidad.md](../../reports/quality/summary/resumen-calidad.md), generado por `npm run calidad:resumen` a partir de las evidencias (no se escribe a mano). Detalle y justificación en [docs/calidad/atributos-de-calidad.md](../calidad/atributos-de-calidad.md). Los umbrales son **criterios**; el estado refleja únicamente lo **ejecutado**: `PASS` exige una prueba ejecutada y un resultado que cumpla el umbral; una herramienta definida, configurada o incluso disponible **no** da `PASS`. Ejecuciones del 2026-11-05 (Jest, ESLint, jscpd, newman) y del 2026-11-18 (k6). Estado global: **18 PASS · 0 FAIL · 1 PENDIENTE**.

### 15.1. Estado de las herramientas

| Herramienta | Definida | Instalada | Configurada | Ejecutada | Resultado obtenido |
|---|---|---|---|---|---|
| Jest + ts-jest + supertest | Sí (ADR-009) | Sí (devDependencies) | Sí (`jest.config.ts`: proyectos `unit`, `integration`, `concurrency`) | Sí (2026-11-05) | 802/802 pruebas, 56 suites |
| Jest Coverage | Sí | Sí (incluida en Jest) | Sí (`collectCoverageFrom`; script `test:coverage`) | Sí (2026-11-05) | Líneas 98,21 % (backend); Productos 99,09 % |
| ESLint + typescript-eslint | Sí | Sí (devDependencies) | Sí (`eslint.config.mjs`: reglas de capas y de módulos) | Sí (2026-11-05) | 0 errores, 0 advertencias |
| ESLint `complexity` | Sí | Sí (parte de ESLint) | Parcial: se aplica por línea de comandos en `calidad:complejidad`, no está en `eslint.config.mjs` | Sí (2026-11-05) | 0 funciones de Productos > 10; 1 fuera de Productos (Usuarios, 33) |
| Prettier | Sí | Sí (devDependencies) | Sí (`.prettierrc`) | Sí (en consola; no genera archivo en `reports/`) | Formato correcto (sin evidencia en `reports/`) |
| TypeScript (`tsc`) | Sí (ADR-009) | Sí (devDependencies) | Sí (`tsconfig*.json`) | Sí (en consola; no genera archivo en `reports/`) | Compilación sin errores (sin evidencia en `reports/`) |
| OpenAPI + Ajv + yaml | Sí | Sí (devDependencies) | Sí (`docs/api/openapi.yaml`; prueba de conformidad) | Sí (2026-11-05) | 12/12 pruebas de conformidad |
| Postman / newman | Sí (colección y entorno) | Sí (newman 6.2.2 global; **no** está en `package.json`) | Sí (`calidad:postman`) | Sí (2026-11-05) | 41 solicitudes, 84/84 aserciones |
| jscpd | Sí | No instalada: se descarga con `npx --yes jscpd@4` (no está en `package.json`) | Sí (script `calidad:duplicacion`) | Sí (2026-11-05) | 2,11 % de líneas duplicadas |
| k6 | Sí (script con umbrales) | No como binario (`k6: command not found`); se ejecuta con la imagen Docker `grafana/k6:latest` (k6 v2.3.0), ya presente; el daemon de Docker responde | Sí (`backend/tests/performance/productos.js`: 5 VU, 45 s, 5 endpoints, umbrales) | Sí (2026-11-18) | p50 14,21 ms · p95 168,57 ms · p99 464,36 ms · 17,23 req/s · 0 % de error |
| OWASP ZAP | Sí (procedimiento del quickstart §14) | No como binario; imagen Docker oficial `ghcr.io/zaproxy/zaproxy:stable` (ZAP 2.17.0) | Sí (línea de comandos del quickstart §14; sin archivo de configuración propio) | Sí (2026-11-18) | 0 alertas de riesgo Alto (0 Medio, 0 Bajo; 3 informativas) |
| SonarQube / SonarCloud | No: decisión de no incorporarla | — | — | — | — |

### 15.2. Matriz QA → herramienta → evidencia → estado

La columna «Evidencia» indica si el archivo **existe** en `reports/` o **FALTA**. Las tres cadenas de QA y AC se relacionan en [atributos-de-calidad.md §2.1](../calidad/atributos-de-calidad.md).

| ID QA | Atributo | Escenario | Métrica | Umbral | Herramienta | Evidencia | Estado |
|---|---|---|---|---|---|---|---|
| QA-01.1 | Rendimiento | 5 vendedores operan productos a la vez | Latencia p50 | < 200 ms | k6 | `reports/quality/performance/productos-resumen.json` (existe) | **PASS** — 14,21 ms |
| QA-01.2 | Rendimiento | ídem | Latencia p95 | < 500 ms | k6 | `reports/quality/performance/productos-resumen.json` (existe) | **PASS** — 168,57 ms |
| QA-01.3 | Rendimiento | ídem | Latencia p99 | < 1000 ms | k6 | `reports/quality/performance/productos-resumen.json` (existe) | **PASS** — 464,36 ms |
| QA-01.4 | Rendimiento | ídem | Throughput (5 VU) | ≥ 10 req/s | k6 | `reports/quality/performance/productos-resumen.json` (existe) | **PASS** — 17,23 req/s |
| QA-01.5 | Rendimiento | ídem | Tasa de error HTTP | < 1 % | k6 | `reports/quality/performance/productos-resumen.json` (existe) | **PASS** — 0 % (0 de 822) |
| QA-02.1 | Seguridad | Acceso sin sesión, con rol incorrecto o a un producto ajeno/inexistente | Pruebas de rechazo (401/403) aprobadas | 100 % | Jest + supertest | `reports/quality/summary/jest-resultados.json` (existe) | **PASS** — 116/116 (conteo por nombre de prueba) |
| QA-02.2 | Seguridad | Análisis dinámico básico de la API | Alertas de riesgo Alto | 0 | OWASP ZAP | `reports/quality/security/zap-reporte.json` (existe) | **PASS** — 0 alertas de riesgo Alto (0 Medio, 0 Bajo; 3 informativas) |
| QA-03.1 | Mantenibilidad | Cambio de código en un módulo | Errores de lint | 0 | ESLint | `reports/quality/maintainability/eslint.json` (existe) | **PASS** — 0 errores, 0 advertencias |
| QA-03.2 | Mantenibilidad | ídem | Importaciones ilegales entre capas o módulos | 0 | ESLint (`no-restricted-imports`) | `reports/quality/maintainability/eslint.json` (existe) | **PASS** — 0 |
| QA-03.3 | Mantenibilidad | ídem | Funciones de Productos con complejidad > 10 | 0 | ESLint (`complexity`) | `reports/quality/maintainability/complejidad.json` (existe) | **PASS** — 0 |
| QA-03.4 | Mantenibilidad | ídem | Duplicación de código | ≤ 3 % | jscpd | `reports/quality/maintainability/jscpd-report.json` (existe) | **PASS** — 2,11 % |
| QA-04.1 | Testabilidad | Verificar reglas sin infraestructura | Cobertura de líneas, módulo Productos | ≥ 85 % | Jest Coverage | `reports/quality/coverage/resumen-cobertura.md` (existe) | **PASS** — 99,09 % |
| QA-04.2 | Testabilidad | ídem | Líneas, dominio + aplicación | ≥ 90 % | Jest Coverage | `reports/quality/coverage/resumen-cobertura.md` (existe) | **PASS** — 100 % |
| QA-04.3 | Testabilidad | ídem | Ramas, dominio + aplicación | ≥ 80 % | Jest Coverage | `reports/quality/coverage/resumen-cobertura.md` (existe) | **PASS** — 96,23 % |
| QA-04.4 | Testabilidad | Suite completa del backend | Pruebas aprobadas | 100 % | Jest | `reports/quality/summary/jest-resultados.json` (existe) | **PASS** — 802/802 (56 suites) |
| QA-05.1 | Interoperabilidad | Contrato OpenAPI frente a la API real | Pruebas de conformidad aprobadas | 100 % | OpenAPI + Jest + Ajv | `reports/quality/summary/jest-resultados.json` (existe) | **PASS** — 12/12 |
| QA-05.2 | Interoperabilidad | Colección Postman de Productos | Aserciones aprobadas | 100 % | Postman (newman) | `reports/quality/interoperability/newman-resultados.json` (existe) | **PASS** — 84/84 |
| QA-06.1 | Disponibilidad | API y base de datos responden | Pruebas de `GET /salud` aprobadas | 100 % | Jest + supertest | `reports/quality/summary/jest-resultados.json` (existe) | **PASS** — 4/4 |
| QA-06.2 | Disponibilidad | Solicitudes durante la carga | Solicitudes exitosas | ≥ 99 % | k6 | `reports/quality/performance/productos-resumen.json` (existe) | **PASS** — 100 % (822 de 822) |

### 15.3. Correspondencia AC ↔ QA

| Atributo | AC | QA | Métrica | Herramienta | Estado |
|---|---|---|---|---|---|
| Rendimiento | AC-01 | QA-01 | Latencia p50/p95/p99, throughput, tasa de error | k6 | **PASS** (QA-01.1 a 01.5) |
| Escalabilidad | AC-02 | — (sin QA) | No definida | — | **PENDIENTE** (sin QA) |
| Disponibilidad | AC-03 | QA-06 | Pruebas de `GET /salud`; solicitudes exitosas bajo carga | Jest + supertest; k6 | **PASS** (QA-06.1 y 06.2) |
| Seguridad | AC-04 | QA-02 | Pruebas de rechazo 401/403; alertas de riesgo Alto | Jest + supertest; OWASP ZAP | QA-02.1 **PASS** · QA-02.2 **PASS** |
| Consistencia del inventario | AC-05 | — (sin QA) | No definida (depende del módulo Inventario, PLANIFICADO) | — | **PENDIENTE** (sin QA) |
| Mantenibilidad | AC-06 | QA-03 | Errores de lint, importaciones ilegales, complejidad, duplicación | ESLint, jscpd | **PASS** (QA-03.1 a 03.4) |
| Testabilidad (subcaracterística de Mantenibilidad) | AC-06 *(no tiene AC propio)* | QA-04 | Cobertura de líneas y ramas; pruebas aprobadas | Jest Coverage, Jest | **PASS** (QA-04.1 a 04.4) |
| Trazabilidad | AC-07 | — (sin QA) | No definida (los eventos de seguridad se verifican con pruebas funcionales) | — | **PENDIENTE** (sin QA) |
| Usabilidad | AC-08 | — (sin QA) | No definida (no existe interfaz de usuario) | — | **PENDIENTE** (sin QA) |
| Interoperabilidad | — *(sin AC)* | QA-05 | Conformidad OpenAPI; aserciones Postman | OpenAPI + Jest + Ajv; newman | **PASS** (QA-05.1 y 05.2) |

Un AC sin QA queda **PENDIENTE**: ningún documento define todavía su escenario medible. QA-04 se trata como subcaracterística de AC-06 y QA-05 procede del contrato REST de ADR-009 (no figura en `requisitos/04`).

### 15.4. Hallazgos reales de la medición

No son fallos de umbral: `PoliticaAcceso.permitir` tiene complejidad ciclomática 33; jscpd detecta 5 clones (3 entre Negocios y Productos, consecuencia del aislamiento entre módulos que impone ADR-001, y 2 dentro de Negocios). Detalle en [atributos-de-calidad.md](../calidad/atributos-de-calidad.md).

---

## 16. Implementación y despliegue

### 16.1. Desarrollo

Backend en `backend/` (Node.js ≥ 22, TypeScript, NestJS). Guía reproducible paso a paso: [specs/003-gestion-productos/quickstart.md](../../specs/003-gestion-productos/quickstart.md). Scripts de `backend/package.json`:

| Propósito | Scripts |
|---|---|
| Compilar y ejecutar | `build`, `start`, `start:dev` |
| Calidad estática | `lint`, `format` |
| Pruebas | `test` (= `test:unit`), `test:unit`, `test:integration`, `test:concurrency`, `test:coverage` |
| Base de datos | `migration:run`, `migration:revert`, `admin:crear`, `bd:local` |
| Evidencias de calidad | `calidad:cobertura`, `calidad:lint`, `calidad:complejidad`, `calidad:duplicacion`, `calidad:interoperabilidad`, `calidad:postman`, `calidad:resumen` |

### 16.2. Base de datos local

`npm run bd:local` levanta un PostgreSQL local sin Docker (paquete de desarrollo `embedded-postgres`, datos en `backend/.pgdata`, UTF-8). Es solo una comodidad de desarrollo y puede sustituirse por cualquier PostgreSQL configurado en `.env`. Las pruebas de integración y de concurrencia usan la base `marketplace_pruebas`.

### 16.3. Configuración

Variables de entorno (`backend/.env.example`): `ENTORNO`, `CONFIANZA_PROXY`, `PUERTO`, `BD_HOST`, `BD_PUERTO`, `BD_USUARIO`, `BD_CONTRASENA`, `BD_NOMBRE`, `BD_NOMBRE_PRUEBAS`, `SESION_INACTIVIDAD_MINUTOS`, `ACCESO_INTENTOS_MAXIMOS`, `ACCESO_BLOQUEO_MINUTOS`, y los del primer Administrador (`ADMIN_CORREO`, `ADMIN_CONTRASENA`, `ADMIN_NOMBRE`). `.env` no se versiona.

### 16.4. CI/CD

**No existe** (no hay flujos de integración continua en el repositorio). Estado: **PENDIENTE** (sin plataforma ni procedimiento definidos). Los comandos `npm run lint`, `build` y `test:*` son ejecutables en secuencia y podrían ser los pasos de un pipeline futuro.

### 16.5. Producción

**Sin entorno de despliegue definido** (estado: **PENDIENTE**). Lo que la aplicación ya exige: `ENTORNO` distinto de `local` (HTTPS obligatorio y cookie `Secure`), `CONFIANZA_PROXY=true` solo si hay un proxy inverso de confianza que termina TLS, un PostgreSQL gestionado fuera de la aplicación y la aplicación de las migraciones (`migration:run`). La estrategia de despliegue y la terminación TLS están **PENDIENTES**; el respaldo (RNF-09) está **PENDIENTE / DIFERIDO** y se definirá antes del despliegue productivo.

### 16.6. Monitoreo

Existentes: `GET /salud` (200 con la base disponible, 503 sin ella), el registro de eventos de seguridad y el registro en servidor (`Logger`) de los errores no previstos, que se responden de forma genérica. **No existen** métricas, alertas ni paneles: **PLANIFICADO** (táctica de monitoreo de §7.3).

---

## 17. Escalabilidad y evolución

La solución parte como Monolito Modular y mantiene una separación interna que permite evolucionar determinados módulos cuando el crecimiento lo requiera (DA-01, DA-06). Hoy no hay medición de escalabilidad ([§5.2](#52-escalabilidad-ac-02)); lo siguiente son **capacidades de evolución** de la arquitectura, no resultados.

### 17.1. Crecimiento del monolito

- **Nuevos módulos**: crear `src/modules/<modulo>/` con sus cuatro capas, un `index.ts` público y un módulo NestJS; añadirlo a la lista `MODULOS` de `backend/eslint.config.mjs` (para que se apliquen las reglas de capas y de módulos) y registrar su migración. Así se incorporaron Negocios y Productos sin modificar la lógica de los anteriores; los únicos cambios en módulos previos fueron **aditivos** en su contrato público.
- **Separación de responsabilidades**: la dependencia entre módulos es acíclica y solo por API pública ([§8.6](#86-dependencias-entre-módulos)); Productos obtiene el negocio por un puerto y no por la tabla de otro módulo.
- **Caché** (ADR-005): selectiva, para catálogo, productos y datos públicos de negocios, con invalidación al cambiar la fuente; nunca para el stock en compras. PLANIFICADA; el catálogo decidirá cómo invalidarla cuando cambien precio, actividad o publicación.
- **Procesamiento asíncrono**: previsto solo para operaciones que no requieran respuesta inmediata (por ejemplo, notificaciones). PLANIFICADO.
- **Evolución a servicios independientes**: posible si un módulo requiere mayor independencia o capacidad. Los puertos y la ausencia de claves foráneas entre módulos reducen el costo de extraer uno, pero **no se ha decidido ni diseñado**; el estilo vigente es el Monolito Modular.

### 17.2. Deuda técnica conocida

`PoliticaAcceso.permitir` es una función única con un `switch` que crece con cada módulo (complejidad 33). Alternativa a evaluar al incorporar Inventario: una tabla de reglas por operación, solo si simplifica la política sin cambiar su comportamiento. No se modificó para «mejorar la métrica».

### 17.3. Riesgos y compromisos arquitectónicos

| ID | Riesgo | Impacto | Mitigación | Estado de la mitigación |
|---|---|---|---|---|
| R-01 | Crecimiento de usuarios, negocios y pedidos | Alto | Modularidad y escalamiento progresivo | Modularidad IMPLEMENTADA |
| R-02 | Sobreventa de productos | Muy alto | Control de concurrencia en inventario (ADR-003) | PLANIFICADA |
| R-03 | Fallos de servicios externos | Alto | Adaptadores y manejo controlado de errores | PLANIFICADA (no hay integraciones) |
| R-04 | Acceso no autorizado a información | Muy alto | Autenticación, autorización y aislamiento entre negocios | IMPLEMENTADA y probada |
| R-05 | Aumento de complejidad del monolito | Alto | Separación modular y Clean Architecture, verificadas por ESLint | IMPLEMENTADA |
| R-06 | Información desactualizada en caché | Medio | Caché selectiva, excluyendo el stock | PLANIFICADA |
| R-07 | Pérdida de información | Alto | Respaldo y recuperación (RNF-09) | **PENDIENTE / DIFERIDO** (se definirá antes del despliegue productivo) |

**Compromisos asumidos.** *Monolito Modular*: simplicidad de despliegue y operación a cambio de que un fallo de la aplicación afecte a todos los módulos y de exigir disciplina para sostener la modularidad (hoy automatizada con ESLint). *Clean Architecture*: mantenibilidad y testabilidad a cambio de más capas y archivos. *Consistencia*: se prioriza frente a una actualización simplificada. *Caché*: rendimiento a cambio del riesgo de datos desactualizados, por eso es selectiva. *Integraciones externas*: capacidades especializadas a cambio de dependencias (indisponibilidad, cambios), reducidas con adaptadores. Los compromisos se revisan al evolucionar el sistema y, si cambian las condiciones, mediante nuevos ADR.

---

## 18. Trazabilidad arquitectónica

Cadena completa: **requisito → historia → atributo de calidad → driver → ADR → módulo → componente → prueba → evidencia**. Solo se rellenan las relaciones respaldadas por la documentación o el código; donde no existe respaldo se indica «—». El detalle por requisito está en [docs/calidad/trazabilidad.md](../calidad/trazabilidad.md); los atributos de Productos usan los identificadores QA de [§15](#15-medición-de-atributos-de-calidad). Rutas de código relativas a `backend/src/modules/`; de pruebas, a `backend/tests/`. Evidencia común a lo implementado: `reports/quality/summary/jest-resultados.json` y `reports/quality/coverage/`.

### 18.1. Funcionalidades implementadas

| Requisito | Historia | Atributo | Driver | ADR | Módulo · componente | Prueba |
|---|---|---|---|---|---|---|
| RF-01 Registrar usuarios | HU-01 | Seguridad | DA-03 | 006, 009 | Usuarios · `registrar-usuario.ts` | `unit/usuarios/aplicacion/autenticacion.spec.ts`; `integration/usuarios/registro.e2e-spec.ts`; `concurrency/registro-concurrente.spec.ts` |
| RF-02 Iniciar y cerrar sesión | HU-02 | Seguridad | DA-03 | 006, 009 | Usuarios · `iniciar-sesion.ts`, `cerrar-sesion.ts`, `validar-sesion.ts` | `autenticacion.spec.ts`; `integration/usuarios/sesion.e2e-spec.ts`; `concurrency/bloqueo-concurrente.spec.ts` |
| RF-03 Perfil | HU-03 | Seguridad | DA-03 | 006 | Usuarios · `obtener-perfil.ts`, `actualizar-perfil.ts` | `unit/usuarios/aplicacion/perfil.spec.ts`; `integration/usuarios/perfil.e2e-spec.ts` |
| RF-04 Roles | HU-04 | Seguridad | DA-03 | 006 | Usuarios · `cambiar-rol-usuario.ts` | `cambiar-rol.spec.ts`; `integration/usuarios/roles.e2e-spec.ts`; `concurrency/cambio-rol-concurrente.spec.ts` |
| RF-05 Control de acceso | HU-04 | Seguridad (QA-02.1) | DA-03 | 006 | Usuarios · `politica-acceso.ts`, guardias | `unit/usuarios/dominio/politica-acceso.spec.ts`; `integration/usuarios/eventos-seguridad.e2e-spec.ts` |
| RF-06 Registrar negocio | HU-05 | Seguridad, Mantenibilidad | DA-03, DA-06 | 001, 002, 006 | Negocios · `registrar-negocio.ts` | `unit/negocios/aplicacion/registrar-negocio.spec.ts`; `integration/negocios/registro.e2e-spec.ts`; `concurrency/registro-negocio-concurrente.spec.ts` |
| RF-07, RF-08 Información y ubicación | HU-06 | Seguridad | DA-03 | 006 | Negocios · `actualizar-negocio.ts`, `registrar-ubicacion.ts` | `actualizar-negocio.spec.ts`; `integration/negocios/actualizacion.e2e-spec.ts`; `concurrency/actualizacion-negocio-concurrente.spec.ts` |
| RF-09 Activar/desactivar negocio | HU-07 | Seguridad | DA-03 | 006 | Negocios · `cambiar-estado-negocio.ts` | `cambiar-estado-negocio.spec.ts`; `integration/negocios/estado.e2e-spec.ts`; `concurrency/estado-negocio-concurrente.spec.ts` |
| RF-10 Información pública | HU-08 | Seguridad | DA-03 | 006 | Negocios · `consultar-negocio.ts` | `consultar-negocio.spec.ts`; `integration/negocios/consulta.e2e-spec.ts` |
| RF-11, RF-15, RF-16 Registrar producto, categoría, descripción | HU-09 | Seguridad (QA-02), Mantenibilidad (QA-03), Interoperabilidad (QA-05) | DA-03, DA-06 | 002, 006, 009 | Productos · `registrar-producto.ts`, `dominio/producto.ts`, `categoria-producto.ts` | `unit/productos/aplicacion/registrar-producto.spec.ts`; `integration/productos/registro.e2e-spec.ts`; `unit/productos/dominio/producto.spec.ts` |
| RF-12, RF-14 Actualizar información y precio | HU-10 | Seguridad (QA-02) | DA-03 | 006 | Productos · `actualizar-producto.ts`, `dominio/precio.ts` | `actualizar-producto.spec.ts`; `integration/productos/actualizacion.e2e-spec.ts`; `concurrency/actualizacion-producto-concurrente.spec.ts`; `precio.spec.ts` |
| RF-13 Activar/desactivar producto | HU-11 | Seguridad (QA-02) | DA-03 | 006 | Productos · `cambiar-estado-producto.ts` | `cambiar-estado-producto.spec.ts`; `integration/productos/estado.e2e-spec.ts`; `concurrency/estado-producto-concurrente.spec.ts` |
| RF-17 Publicar en el catálogo | HU-12 | Seguridad, Testabilidad (QA-04) | DA-03, DA-06 | 006 | Productos · `cambiar-publicacion-producto.ts` | `cambiar-publicacion-producto.spec.ts`; `integration/productos/publicacion.e2e-spec.ts`; `concurrency/publicar-frente-a-precio.spec.ts` |
| RF-05, RNF-11, RNF-13 sobre productos | HU-10 (CA-03) | Seguridad (QA-02.1, QA-02.2) | DA-03 | 006 | Usuarios + Productos · `acceso-producto.ts` | `integration/productos/*.e2e-spec.ts` con dos negocios; `eventos-seguridad.e2e-spec.ts` |
| RNF-07, RNF-08 Disponibilidad básica | — | Disponibilidad (QA-06) | DA-04 | 001 (contribuye) | Transversal · `salud.controller.ts`, filtros de errores | `unit/compartido/salud.controller.spec.ts`; `integration/compartido/salud.e2e-spec.ts` |
| Contrato REST | — | Interoperabilidad (QA-05) | — | 009 | `docs/api/openapi.yaml`, DTO | `integration/interoperabilidad/openapi-contrato.e2e-spec.ts`; colección Postman |
| RF-98, RF-99 (solo para eventos de seguridad) | HU-60 | — (sin QA) | DA-07 | 006 (contribuye) | Auditoría · `RegistroEventosSeguridad` | `integration/*/eventos-seguridad.e2e-spec.ts` |

### 18.2. Funcionalidades planificadas

Sin código ni pruebas; solo las relaciones que la documentación respalda.

| Requisito | Historia | Atributo | Driver | ADR | Módulo | Estado |
|---|---|---|---|---|---|---|
| RF-18 a RF-23 | HU-13 a HU-15 | Rendimiento | DA-02 | 005 | Catálogo | PLANIFICADO |
| RF-24 a RF-30 | HU-16 a HU-21 | Consistencia (AC-05) | DA-05 | 003 | Inventario | PLANIFICADO |
| RF-31 a RF-39 | HU-22 a HU-25 | Rendimiento | DA-02 | 007 (contribuye) | Carrito | PLANIFICADO |
| RF-40 a RF-53 | HU-26 a HU-34 | Consistencia, Trazabilidad | DA-05, DA-06 | 003, 007 | Pedidos | PLANIFICADO |
| RF-54 a RF-64 | HU-35 a HU-41 | Seguridad, Disponibilidad | DA-03, DA-06 (principales); DA-04 (contribuye) | 004 | Pagos | PLANIFICADO |
| RF-65 a RF-71 y RF-84 a RF-89 | HU-42 a HU-45, HU-52 a HU-55 | — (sin atributo ni ADR propio en la documentación) | — | — | Recojo; Notificaciones | PLANIFICADO |
| RF-72 a RF-83 | HU-46 a HU-51 | Disponibilidad, Trazabilidad | DA-04, DA-07 | 008 | Delivery | PLANIFICADO |
| RF-90 a RF-96 (salvo RF-93, ya en Usuarios) | HU-56 a HU-59 | Seguridad, Trazabilidad | DA-03 | 006 | Administración | PLANIFICADO |
| RF-97, RF-100, RF-101 | HU-60 (RF-97), HU-61 (RF-100), HU-62 (RF-101) | — (sin QA) | DA-07 | 006 (contribuye) | Auditoría de operaciones de negocio; la de seguridad ya existe | PLANIFICADO |

---

## 19. Estado actual de implementación

Verificado frente a `backend/src/modules/`, `specs/` y `backend/tests/`.

| Módulo | Estado | Evidencia |
|---|---|---|
| Usuarios | **IMPLEMENTADO** | `backend/src/modules/usuarios/` · [spec 001](../../specs/001-usuarios-autenticacion-roles/spec.md) (todas las tareas completas) · `tests/unit/usuarios` (186), `tests/integration/usuarios` (55), 3 pruebas de concurrencia |
| Negocios | **IMPLEMENTADO** | `backend/src/modules/negocios/` · [spec 002](../../specs/002-gestion-negocios/spec.md) (todas las tareas completas) · `tests/unit/negocios` (87), `tests/integration/negocios` (81), 3 pruebas de concurrencia |
| Productos (gestión) | **IMPLEMENTADO** | `backend/src/modules/productos/` · [spec 003](../../specs/003-gestion-productos/spec.md): T001–T050 completas. Siguen abiertas T051 (parcial) y T075, **de validación de calidad** (falta la medición manual de SC-001; T068, OWASP ZAP, y T074 están cerradas), no de funcionalidad · `tests/unit/productos` (154), `tests/integration/productos` (114), 3 pruebas de concurrencia |
| Auditoría — eventos de seguridad | **IMPLEMENTADO** | `backend/src/modules/auditoria/` · pruebas `eventos-seguridad.e2e-spec.ts` de Usuarios, Negocios y Productos |
| Auditoría — operaciones de negocio (RF-97, RF-100, RF-101) | PLANIFICADO | Sin código; depende de Pedidos, Pagos, Inventario y Delivery |
| Transversal (`GET /salud`, configuración HTTP, filtro de errores) | **IMPLEMENTADO** | `backend/src/compartido/` · `tests/unit/compartido`, `tests/integration/compartido` |
| Catálogo (consulta) | PLANIFICADO | Sin código ni spec; [RF-18 a RF-23](../../requisitos/03-requisitos-funcionales.md) |
| Inventario | PLANIFICADO | Sin código ni spec; [ADR-003](../../arquitectura/decisiones/ADR-003-consistencia-inventario.md) |
| Carrito | PLANIFICADO | Sin código ni spec; RF-31 a RF-39 |
| Pedidos | PLANIFICADO | Sin código ni spec; [ADR-007](../../arquitectura/decisiones/ADR-007-pedidos-multivendedor.md) |
| Pagos | PLANIFICADO | Sin código ni spec; [ADR-004](../../arquitectura/decisiones/ADR-004-integracion-pagos.md) |
| Recojo | PLANIFICADO | Sin código ni spec; RF-65 a RF-71 |
| Delivery | PLANIFICADO | Sin código ni spec; [ADR-008](../../arquitectura/decisiones/ADR-008-delivery.md) |
| Notificaciones | PLANIFICADO | Sin código ni spec; RF-84 a RF-89; **requiere un ADR específico antes de implementarse** (no existe) |
| Administración | PLANIFICADO | Sin código ni spec (RF-93 ya está en Usuarios); RF-90 a RF-96 |
| Aplicación web / PWA | PLANIFICADO | No existe `frontend/` |
| Caché | PLANIFICADO | [ADR-005](../../arquitectura/decisiones/ADR-005-estrategia-cache.md); sin código |
| Respaldo y recuperación (RNF-09) | PENDIENTE | **Diferido**: se definirá antes del despliegue productivo; sin RPO/RTO |
| CI/CD | PENDIENTE | No hay flujos de integración continua |
| Entorno de producción | PENDIENTE | Sin despliegue definido |

Mediciones QA con escenario definido: 19 PASS, 0 FAIL, 0 PENDIENTE (k6 y OWASP ZAP ejecutados el 2026-11-18). Sin escenario medible, **PENDIENTE**: AC-02, AC-05, AC-07, AC-08; RNF-09, **PENDIENTE / DIFERIDO**; y SC-001 de la spec 003, pendiente de medición manual — [§15](#15-medición-de-atributos-de-calidad).

---

## 20. Conclusiones

La arquitectura del Marketplace Multivendedor responde a las necesidades funcionales y de calidad identificadas mediante un **Monolito Modular** con **Clean Architecture** interna. Esta combinación permitió desarrollar una solución integrada, con módulos de responsabilidades claras, sin introducir la complejidad operacional de una arquitectura distribuida. Ambas decisiones dejaron de ser solo documentación: están **implementadas en cuatro módulos y verificadas por herramienta** (0 importaciones ilegales entre capas y módulos).

El control de acceso por rol y por pertenencia (ADR-006), decidido en cada caso de uso mediante una política reutilizable, hizo posible el aislamiento entre negocios que exige el modelo multivendedor; está respaldado por 116 pruebas de rechazo con dos negocios reales. Los mismos mecanismos de consistencia que exigirá el inventario (restricciones en la base, actualizaciones condicionadas, pruebas de concurrencia) ya se aplican a negocios y productos.

La medición de calidad es **defendible porque distingue criterio, resultado y estado**: 19 mediciones QA aprobadas con evidencia real y ninguna fallida ni pendiente (no significa que todos los atributos del sistema estén validados: los que no tienen escenario medible siguen **PENDIENTE**). La seguridad dinámica con OWASP ZAP se midió como análisis básico sin sesión: las rutas protegidas respondieron 401/403 y no se analizaron autenticadas, por lo que no es una auditoría de seguridad completa. El rendimiento se midió con k6 sobre los cinco endpoints de Productos y cumplió todos sus umbrales en una ejecución local ligera. Se registraron además hallazgos reales —la complejidad de la política de acceso y las brechas documentales de `requisitos/04` y `requisitos/05`— sin ocultarlos ni «corregir la métrica».

Quedan por construir la mayor parte de los módulos funcionales (catálogo, inventario, carrito, pedidos, pagos, entrega, administración y notificaciones), la aplicación web y las decisiones de operación (respaldos, despliegue y CI/CD). Las decisiones ya aceptadas (ADR-003, ADR-004, ADR-005, ADR-007, ADR-008) conservan su vigencia y se materializarán al implementar esos módulos; la trazabilidad de [§18](#18-trazabilidad-arquitectónica) permite hacerlo sin perder el vínculo con los requisitos, los drivers y los atributos de calidad.

---

## 21. Referencias

**Propuesta y requisitos**

- [docs/propuesta/01-descripcion-y-alcance.md](../propuesta/01-descripcion-y-alcance.md)
- [requisitos/02-actores-y-casos-de-uso.md](../../requisitos/02-actores-y-casos-de-uso.md)
- [requisitos/03-requisitos-funcionales.md](../../requisitos/03-requisitos-funcionales.md)
- [requisitos/04-atributos-de-calidad.md](../../requisitos/04-atributos-de-calidad.md)
- [requisitos/05-drivers-arquitectonicos.md](../../requisitos/05-drivers-arquitectonicos.md)
- [analisis-del-sistema/01-historias-de-usuario.md](../../analisis-del-sistema/01-historias-de-usuario.md)

**Arquitectura**

- [arquitectura/estilo-arquitectonico.md](../../arquitectura/estilo-arquitectonico.md)
- [arquitectura/enfoque/enfoque-arquitectonico.md](../../arquitectura/enfoque/enfoque-arquitectonico.md)
- [arquitectura/diagramas/](../../arquitectura/diagramas/README.md)
- ADR: [001](../../arquitectura/decisiones/ADR-001-monolito-modular.md) · [002](../../arquitectura/decisiones/ADR-002-clean-architecture.md) · [003](../../arquitectura/decisiones/ADR-003-consistencia-inventario.md) · [004](../../arquitectura/decisiones/ADR-004-integracion-pagos.md) · [005](../../arquitectura/decisiones/ADR-005-estrategia-cache.md) · [006](../../arquitectura/decisiones/ADR-006-autenticacion-autorizacion.md) · [007](../../arquitectura/decisiones/ADR-007-pedidos-multivendedor.md) · [008](../../arquitectura/decisiones/ADR-008-delivery.md) · [009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md)

**Especificaciones de las funcionalidades implementadas**

- [specs/001-usuarios-autenticacion-roles/](../../specs/001-usuarios-autenticacion-roles/spec.md)
- [specs/002-gestion-negocios/](../../specs/002-gestion-negocios/spec.md)
- [specs/003-gestion-productos/](../../specs/003-gestion-productos/spec.md) (incluye `quickstart.md`, la guía reproducible)

**Calidad, contratos y evidencias**

- [docs/calidad/atributos-de-calidad.md](../calidad/atributos-de-calidad.md) · [herramientas-y-medicion.md](../calidad/herramientas-y-medicion.md) · [trazabilidad.md](../calidad/trazabilidad.md)
- [docs/api/openapi.yaml](../api/openapi.yaml) · [colección Postman](../api/postman/marketplace-productos.postman_collection.json)
- [reports/quality/](../../reports/quality/README.md) · [resumen de calidad](../../reports/quality/summary/resumen-calidad.md)

**Código**

- `backend/src/modules/` · `backend/tests/` · `backend/migrations/`

---

## Anexo A. Concordancia con la numeración anterior del SDD

La consolidación reordenó el documento. Varios archivos del repositorio (especificaciones, ADR, constitución) citan secciones con la numeración anterior; esta tabla permite resolverlas.

| Sección anterior | Sección actual |
|---|---|
| §1.3 Descripción general | §2.3 |
| §2 Contexto y alcance | §2 |
| §3.1 / §3.2 / §3.3 Requisitos relevantes, no funcionales, restricciones | §4.1 / §4.2 / §4.3 |
| §4.1 a §4.8 Atributos de calidad | §5.1 a §5.8 (en el mismo orden; §5.9 Interoperabilidad es nueva) |
| §5 Drivers arquitectónicos | §6 |
| §6 Decisiones arquitectónicas | §7 |
| §7 Estilo arquitectónico / §8 Enfoque arquitectónico | §8.2 y §8.3 / §8.4 |
| §9.1 a §9.7 Tácticas arquitectónicas | §7.3 |
| §10.1 Vista de contexto / §10.2 Vista de contenedores | §9 (y §8.1) |
| §11.1 Usuarios / §11.2 Negocios / §11.3 Productos y catálogo | §10.1 / §10.2 / §10.3 (consulta de catálogo: §10.10) |
| §11.4 Inventario / §11.5 Carrito / §11.6 Pedidos | §10.5 / §10.10 / §10.4 |
| §12 Persistencia y datos | §11 |
| §13 Integraciones y servicios externos | §12 (pagos: §10.6) |
| §14 Seguridad | §13 |
| §15 Disponibilidad y recuperación ante fallos | §5.3, §7.3 y §16.6 |
| §16 Escalabilidad y evolución | §17 |
| §17 Relación entre arquitectura y requisitos | §6 y §18 |
| §18 Riesgos, restricciones y compromisos | §17.3 y §4.3 |
| §19 Trazabilidad arquitectónica | §18 |
