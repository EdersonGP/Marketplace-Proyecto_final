# Atributos de calidad medibles

**Alcance**: módulo **Productos** (funcionalidad 003) sobre el Monolito Modular ya implementado (Usuarios, Negocios, Auditoría). El método es aplicable a los módulos siguientes.
**Relación con el curso**: requisitos → atributos de calidad → drivers → decisiones (ADR) → tácticas → implementación → pruebas → medición → evidencia. Este documento cubre los pasos *atributos → medición → evidencia*; la cadena completa está en [trazabilidad.md](trazabilidad.md) y las herramientas en [herramientas-y-medicion.md](herramientas-y-medicion.md).

## 1. Prueba, validación y medición no son lo mismo

| Concepto | Pregunta que responde | Ejemplo en este proyecto | Herramienta |
|----------|-----------------------|--------------------------|-------------|
| **Prueba** | ¿El comportamiento es correcto? | «Un Cliente que intenta registrar un producto recibe 403 y queda un evento `ACCESO_RECHAZADO`.» | Jest + supertest |
| **Validación** | ¿La solución satisface el requisito o el escenario de calidad? | «El contrato OpenAPI coincide con los endpoints reales (QA-05)»; «ningún rol ajeno modifica un producto (QA-02)». | OpenAPI + Jest, Postman |
| **Medición** | ¿Qué valor cuantitativo tiene el atributo? | «El p95 de `PATCH /productos/{id}` es X ms»; «la cobertura de líneas del dominio es 100 %». | k6, Jest Coverage, ESLint |

Una prueba que pasa **no** mide el atributo; una medición sin umbral **no** valida nada. Por eso cada escenario de calidad define un **umbral** (criterio de aceptación) y se registra aparte el **resultado obtenido** con su **estado**: `PASS`, `FAIL` o `PENDIENTE` (la herramienta aún no se ejecutó). Los resultados nunca se escriben a mano: los produce la herramienta y los consolida `npm run calidad:resumen` (ver [reports/quality/](../../reports/quality/README.md)).

## 2. Atributos considerados y su origen

Solo se incluyen atributos con alcance real en Productos. Algunos no figuran todavía en [requisitos/04](../../requisitos/04-atributos-de-calidad.md); se declara para no aparentar una trazabilidad que no existe.

| ID | Atributo | Origen en los requisitos | Driver | Observación |
|----|----------|--------------------------|--------|-------------|
| QA-01 | Rendimiento | RNF-02 (tiempos aceptables con concurrencia) | DA-02 | RNF-01 y RNF-03 (consultas de catálogo, compra) pertenecen a módulos futuros. |
| QA-02 | Seguridad | RNF-10, RNF-11, RNF-12, RNF-13; RF-05 | DA-03 | Núcleo del módulo: aislamiento entre negocios. |
| QA-03 | Mantenibilidad | *(sin RNF en requisitos/04)* — SDD §5.6 | DA-06 | `requisitos/04` lista Mantenibilidad pero no define RNF para ella: **brecha documental**. |
| QA-04 | Testabilidad | *(subcaracterística de Mantenibilidad, ISO/IEC 25010)* | DA-06 | No figura en los requisitos; se deriva de DA-06 y del Principio VIII de la constitución. |
| QA-05 | Interoperabilidad | *(no figura)* — SDD §8.1 y §9 (cliente web → API) | — | Atributo derivado del contrato REST (ADR-009); no tiene driver propio: **brecha documental**. |
| QA-06 | Disponibilidad | RNF-07, RNF-08 | DA-04 | Solo disponibilidad básica; RNF-09 (recuperación, copias de seguridad): **PENDIENTE / DIFERIDO**, se definirá antes del despliegue productivo (no se han fijado RPO ni RTO); no hay infraestructura de alta disponibilidad. |

Escalabilidad (DA-01), Consistencia del inventario (DA-05), Trazabilidad (DA-07) y Usabilidad (DA-08) no se miden aquí: Productos no tiene stock, no registra auditoría de operaciones y no tiene interfaz de usuario.

### 2.1. Correspondencia AC ↔ QA

Dos numeraciones conviven y **no se renumeran**:

- **AC-xx**: atributos de calidad definidos en la documentación de requisitos ([requisitos/04](../../requisitos/04-atributos-de-calidad.md), [requisitos/05](../../requisitos/05-drivers-arquitectonicos.md)): AC-01 Rendimiento, AC-02 Escalabilidad, AC-03 Disponibilidad, AC-04 Seguridad, AC-05 Consistencia, AC-06 Mantenibilidad, AC-07 Trazabilidad, AC-08 Usabilidad.
- **QA-xx**: identificadores de los escenarios de **evaluación y medición** de este proyecto (hoy, del módulo Productos). El número no coincide con el de AC (QA-02 es Seguridad; AC-02 es Escalabilidad): **la correspondencia es la tabla siguiente, no el número**.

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

Un AC sin QA queda **PENDIENTE**: ningún documento define todavía su escenario medible. Un QA sin AC indica su procedencia: **QA-04 (Testabilidad)** se trata como subcaracterística de AC-06 Mantenibilidad (referencia de ISO/IEC 25010 y Principio VIII de la constitución del proyecto); **QA-05 (Interoperabilidad)** procede del contrato REST de [ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md) y no figura en `requisitos/04` (brecha documental). No se asignó ninguna otra correspondencia.

## 3. Matriz de atributos

Los escenarios completos (estímulo, condición, respuesta esperada y decisión/táctica relacionada) están en la sección *Quality Attributes* de la [spec 003](../../specs/003-gestion-productos/spec.md). Los umbrales son criterios **propuestos para un proyecto académico en una máquina local**; son revisables y no son resultados.

| ID | Atributo | Escenario | Métrica | Umbral definido | Herramienta | Evidencia |
|----|----------|-----------|---------|-----------------|-------------|-----------|
| QA-01.1 | Rendimiento | 5 vendedores operan productos a la vez | Latencia p50 | < 200 ms | k6 | `reports/quality/performance/` |
| QA-01.2 | Rendimiento | ídem | Latencia p95 | < 500 ms | k6 | ídem |
| QA-01.3 | Rendimiento | ídem | Latencia p99 | < 1000 ms | k6 | ídem |
| QA-01.4 | Rendimiento | ídem | Throughput con 5 VU | ≥ 10 req/s | k6 | ídem |
| QA-01.5 | Rendimiento | ídem | Tasa de error HTTP | < 1 % | k6 | ídem |
| QA-02.1 | Seguridad | Acceso sin sesión, con rol incorrecto o sobre un producto ajeno/inexistente | Pruebas de rechazo (401/403) aprobadas | 100 % | Jest + supertest | `reports/quality/summary/` |
| QA-02.2 | Seguridad | Análisis básico de la API en ejecución | Alertas de riesgo Alto | 0 | OWASP ZAP | `reports/quality/security/` |
| QA-03.1 | Mantenibilidad | Cambiar un módulo sin romper las reglas de arquitectura | Errores de lint | 0 | ESLint | `reports/quality/maintainability/` |
| QA-03.2 | Mantenibilidad | ídem | Importaciones ilegales entre capas o módulos | 0 | ESLint (`no-restricted-imports`) | ídem |
| QA-03.3 | Mantenibilidad | ídem | Funciones de Productos con complejidad ciclomática > 10 | 0 | ESLint (`complexity`) | ídem |
| QA-03.4 | Mantenibilidad | ídem | Duplicación de código | ≤ 3 % | jscpd | ídem |
| QA-04.1 | Testabilidad | Verificar reglas sin infraestructura | Cobertura de líneas del módulo | ≥ 85 % | Jest Coverage | `reports/quality/coverage/` |
| QA-04.2 | Testabilidad | ídem | Cobertura de líneas, dominio + aplicación | ≥ 90 % | Jest Coverage | ídem |
| QA-04.3 | Testabilidad | ídem | Cobertura de ramas, dominio + aplicación | ≥ 80 % | Jest Coverage | ídem |
| QA-04.4 | Testabilidad | Suite completa del backend | Pruebas aprobadas | 100 % | Jest | `reports/quality/summary/` |
| QA-05.1 | Interoperabilidad | Un cliente consume la API según el contrato | Pruebas de conformidad OpenAPI aprobadas (rutas, métodos, códigos, esquemas) | 100 % | OpenAPI + Jest | `reports/quality/summary/` |
| QA-05.2 | Interoperabilidad | ídem | Aserciones de la colección Postman aprobadas | 100 % | Postman (newman) | `reports/quality/interoperability/` |
| QA-06.1 | Disponibilidad | Comprobar que API y base de datos responden | Pruebas de `GET /salud` aprobadas | 100 % | Jest + supertest | `reports/quality/summary/` |
| QA-06.2 | Disponibilidad | Solicitudes durante la prueba de carga | Solicitudes exitosas | ≥ 99 % | k6 | `reports/quality/performance/` |

## 4. Herramientas, matriz de medición y resultados (ejecuciones del 2026-11-05 y del 2026-11-18)

Este apartado distingue cinco estados por herramienta: **definida** (existe una decisión o un procedimiento), **instalada** (puede ejecutarse hoy), **configurada** (hay un script o una configuración en el repositorio), **ejecutada** (se corrió y dejó evidencia) y **resultado obtenido**. Que una herramienta esté definida, instalada o configurada **no** equivale a un resultado: solo una ejecución con evidencia produce `PASS` o `FAIL`.

### 4.1. Estado de las herramientas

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
| OWASP ZAP | Sí (procedimiento del quickstart §14) | No como binario; se ejecuta con la imagen Docker oficial `ghcr.io/zaproxy/zaproxy:stable` (ZAP 2.17.0, descargada el 2026-11-18; no es dependencia de npm) | Sí (línea de comandos de `zap-api-scan.py` del quickstart §14; no hay archivo de configuración propio) | Sí (2026-11-18) | 0 alertas de riesgo Alto (0 Medio, 0 Bajo; 3 informativas) |
| SonarQube / SonarCloud | No: decisión de no incorporarla | — | — | — | — |

Entorno: Windows 11, Node 24, PostgreSQL embebido local (`npm run bd:local`). Las mediciones de Jest, ESLint, jscpd y newman son del 2026-11-05; las de k6 y OWASP ZAP, del 2026-11-18. Comprobación del 2026-11-18: `k6` no está en el `PATH` pero Docker responde y la imagen `grafana/k6:latest` está descargada; ZAP se ejecutó con la imagen oficial `ghcr.io/zaproxy/zaproxy:stable` (descargada ese día). Ningún archivo de `backend/src/`, `backend/tests/` ni `backend/migrations/` es posterior a la evidencia de Jest.

### 4.2. Matriz QA → herramienta → evidencia → estado

Fuente de los estados: [reports/quality/summary/resumen-calidad.md](../../reports/quality/summary/resumen-calidad.md), generado por `npm run calidad:resumen` (no se escribe a mano). «Evidencia» indica además si el archivo **existe** en `reports/` o **FALTA**.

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

Resultado global: **19 PASS · 0 FAIL · 0 PENDIENTE** de las mediciones con QA definido. No hay `FAIL` y no falta ningún archivo de evidencia. Siguen **PENDIENTE** los AC sin QA (AC-02, AC-05, AC-07, AC-08) y RNF-09, que no tienen escenario medible definido.

**Detalle de la ejecución de OWASP ZAP** (QA-02.2). Se ejecutó el 2026-11-18 (entre las 19:55 y las 20:00, hora local) con ZAP 2.17.0 en la imagen oficial `ghcr.io/zaproxy/zaproxy:stable`: `zap-api-scan.py -t openapi.yaml -f openapi -O http://host.docker.internal:3000 -J zap-reporte.json -r zap-reporte.html -I` (procedimiento del [quickstart §14](../../specs/003-gestion-productos/quickstart.md)), contra el backend compilado y PostgreSQL locales (`GET /salud` correcto). Importó 17 URL de `docs/api/openapi.yaml` y rastreó 62. Resultado: **0 alertas de riesgo Alto, 0 Medio, 0 Bajo** y 3 **informativas** (riesgo 0, no cuentan para el umbral): «A Client Error response code was returned by the server» (61 instancias, respuestas 4xx esperadas de una API sin sesión), «Non-Storable Content» (5: respuestas de `/auth/*` y `/usuarios/yo`, no almacenables) y «Storable and Cacheable Content» (1: `GET /salud`). 120 reglas pasaron sin alertas. Evidencia: `reports/quality/security/zap-reporte.json` (+ `zap-reporte.html` y `zap-consola.log`).

**Detalle de la ejecución de k6** (QA-01 y QA-06.2). k6 se ejecutó el 2026-11-18 con la imagen Docker `grafana/k6:latest` (k6 v2.3.0) contra el backend compilado y PostgreSQL locales: 5 VU, 45 s (10 s de subida, 30 s sostenidos, 5 s de bajada), 160 iteraciones completas, 822 solicitudes (800 de las cinco operaciones de Productos y 22 de preparación), 1441 checks sin fallos y los 9 umbrales del script cumplidos. Las métricas globales incluyen las 22 solicitudes de preparación; filtradas por la etiqueta `escenario:productos` dan p50 14,05 ms, p95 156,58 ms y p99 467,16 ms, también dentro del umbral.

| Métrica de k6 | Valor | Umbral | Estado |
|---|---|---|---|
| `http_req_duration` p50 (`med`) | 14,21 ms | < 200 ms | PASS |
| `http_req_duration` p90 | 108,73 ms | — (sin umbral) | — |
| `http_req_duration` p95 | 168,57 ms | < 500 ms | PASS |
| `http_req_duration` p99 | 464,36 ms | < 1000 ms | PASS |
| `http_reqs` (rendimiento) | 17,23 req/s (822 solicitudes) | ≥ 10 req/s | PASS |
| `http_req_failed` | 0 % (0 de 822) | < 1 % | PASS |
| Solicitudes exitosas | 100 % (822 de 822) | ≥ 99 % | PASS |
| `checks` | 100 % (1441 de 1441) | umbral del script: > 99 % | PASS |
| p95 por operación (registrar, consultar, actualizar, estado, publicación) | 236,59 · 172,10 · 172,65 · 131,72 · 156,58 ms | < 500 ms cada una | PASS |
| Usuarios virtuales | máximo 5 | 5 | — |

Los umbrales de p50 y de rendimiento se evalúan con `npm run calidad:resumen`; k6 evalúa por sí mismo los de p95, p99, errores y `checks`. Máximo observado: 965,84 ms (una solicitud de consulta).

### 4.3. Hallazgos de la medición (no son fallos del umbral, pero son reales)

- **Duplicación (jscpd, 2,11 %)**: 5 clones en total. Tres son **entre módulos** (`acceso-negocio.ts` ↔ `acceso-producto.ts`, 27 líneas; `filtro-errores-negocio.ts` ↔ `filtro-errores-producto.ts`, 17; `negocio.ts` ↔ `producto.ts`, validación de texto, 16) y dos **dentro de Negocios** (DTO de registro y de actualización; `actualizar-negocio.ts` ↔ `registrar-ubicacion.ts`). La duplicación entre módulos es consecuencia directa del Principio III / ADR-001 (los módulos no comparten código salvo por su `index.ts`); extraerla a un módulo común acoplaría Negocios y Productos. No se modificó código para bajar la métrica. Evidencia: `reports/quality/maintainability/jscpd-report.json`.
- **Complejidad de `PoliticaAcceso.permitir` = 33** (`backend/src/modules/usuarios/dominio/politica-acceso.ts`). Es una única función con un `switch` que crece con cada módulo (REGISTRAR/ACTUALIZAR/CAMBIAR_ESTADO/CONSULTAR por módulo). No viola el umbral de Productos (se evalúa por módulo), pero es **deuda de mantenibilidad real** sobre DA-06 y ADR-006: cada módulo nuevo la amplía. No se refactorizó para «mejorar la métrica»; la alternativa natural (una tabla de reglas por operación) debe evaluarse al incorporar el siguiente módulo (Inventario), y solo si no complica la política.
- **Brechas documentales** de `requisitos/04` y `requisitos/05` (QA-03, QA-04, QA-05 sin RNF propio; secciones de Mantenibilidad, Trazabilidad y Usabilidad ausentes en el cuerpo del documento). No se inventaron RNF; se registran en [trazabilidad.md](trazabilidad.md).

## 5. Supuestos y limitaciones

- Los resultados de QA-01 y QA-06.2 se midieron con **5 usuarios virtuales** durante 45 s en una sola máquina, con k6 en contenedor contra el backend y la base de datos locales (una única ejecución): valen para comparar entre ejecuciones y detectar regresiones, **no** para dimensionar producción. Las métricas globales incluyen las 22 solicitudes de preparación del script.
- **SC-001** de la spec 003 (registrar un producto en menos de 2 minutos) mide el tiempo de una **persona**, no se ha medido todavía (**PENDIENTE**, medición manual) y no puede sustituirse por la latencia de la API de QA-01.
- El análisis de ZAP (QA-02.2) es **básico y sin sesión**: al no tener cookie de sesión, las rutas protegidas responden 401/403, de modo que no se examina el comportamiento autenticado (un Vendedor con su negocio). El análisis autenticado queda fuera de alcance, es una sola ejecución y sus 0 alertas Alto no demuestran ausencia de vulnerabilidades. La autorización se verifica aparte con Jest + supertest (QA-02.1, 116/116).
- QA-02.1 identifica las pruebas de rechazo por su nombre (expresión regular); se complementa con el detalle de [reports/quality/summary/jest-resultados.json](../../reports/quality/summary/jest-resultados.json).
- No hay infraestructura de alta disponibilidad (ni se necesita para este proyecto académico): QA-06 mide solo que el servicio responde y que no falla bajo carga ligera. RNF-09 (copias de seguridad, recuperación) está **PENDIENTE / DIFERIDO** y no se evalúa: se definirá antes del despliegue productivo, sin RPO ni RTO fijados todavía.
- SonarQube/SonarCloud **no se incorporó** (decisión razonada en [herramientas-y-medicion.md](herramientas-y-medicion.md)).
