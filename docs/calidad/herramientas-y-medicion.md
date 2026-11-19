# Herramientas de desarrollo, prueba, validación y medición

Distingue **para qué** se usa cada herramienta (no es lo mismo desarrollar, probar, validar y medir) y deja claro **qué está integrado y ejecutado** y qué no. Relacionado: [atributos-de-calidad.md](atributos-de-calidad.md) · [trazabilidad.md](trazabilidad.md) · guía de ejecución en [specs/003-gestion-productos/quickstart.md](../../specs/003-gestion-productos/quickstart.md).

Estados: **EJECUTADA** (hay evidencia real en `reports/quality/`) · **INTEGRADA, SIN EJECUTAR** (hay script o configuración en el repositorio, pero nunca se ejecutó) · **DEFINIDA, SIN INSTALAR NI CONFIGURAR** (solo existe un procedimiento escrito) · **NO INCORPORADA** (decisión explícita).

## A. Herramientas de desarrollo

| Herramienta | Para qué | Estado |
|-------------|----------|--------|
| TypeScript 5 / Node.js 22 / NestJS / TypeORM | Stack del backend (ADR-009) | EJECUTADA (compilación `npm run build`) |
| PostgreSQL (`npm run bd:local` con `embedded-postgres`) | Base de datos local sin Docker | EJECUTADA |
| Prettier | Formato | EJECUTADA |
| Mermaid | Diagramas en `arquitectura/diagramas/` | EJECUTADA (se renderiza en GitHub/VS Code) |

## B. Herramientas de **prueba** (¿el comportamiento es correcto?)

| Herramienta | Qué prueba | Comando | Estado |
|-------------|-----------|---------|--------|
| **Jest** (proyecto `unit`) | Dominio y casos de uso sin infraestructura (puertos simulados) | `npm run test:unit` | EJECUTADA |
| **Jest + supertest** (proyecto `integration`) | API HTTP + PostgreSQL de punta a punta (es la «E2E» de la API; no hay interfaz web que probar) | `npm run test:integration` | EJECUTADA |
| **Jest** (proyecto `concurrency`) | Solicitudes simultáneas: actualizaciones, cambios de estado, publicar frente a quitar precio | `npm run test:concurrency` | EJECUTADA |
| **Postman** (colección + `newman`) | Contrato y respuestas HTTP desde un cliente externo (41 solicitudes, 84 aserciones: endpoints, códigos, esquemas, autenticación y escenarios negativos) | `npm run calidad:postman` | EJECUTADA (84/84) |

## C. Herramientas de **validación** (¿satisface el requisito o escenario?)

| Herramienta | Qué valida | Estado |
|-------------|-----------|--------|
| **OpenAPI 3** ([docs/api/openapi.yaml](../api/openapi.yaml)) | Especificación del contrato REST de los módulos implementados | EJECUTADA |
| **Jest + Ajv** (`tests/integration/interoperabilidad/openapi-contrato.e2e-spec.ts`) | Cada operación documentada existe en la API real (y viceversa), con el mismo código de éxito, y las respuestas reales cumplen los esquemas | EJECUTADA |
| **Jest + supertest** (casos negativos de rol y pertenencia con dos negocios reales) | Aislamiento entre negocios (RNF-13) y control de acceso por rol (RNF-11) | EJECUTADA |
| **OWASP ZAP** | Análisis básico de seguridad sobre la API en ejecución | EJECUTADA (2026-11-18, ZAP 2.17.0 con la imagen Docker oficial `ghcr.io/zaproxy/zaproxy:stable`; no es dependencia de npm; análisis básico sin sesión; 0 alertas de riesgo Alto; ver [atributos-de-calidad.md §4.1](atributos-de-calidad.md)) |

## D. Herramientas de **medición de calidad** (¿qué valor tiene el atributo?)

| Herramienta | Mide | Atributo | Comando | Estado |
|-------------|------|----------|---------|--------|
| **k6** | p50, p95, p99, throughput, tasa de error, usuarios virtuales | QA-01, QA-06 | `docker run … grafana/k6 run … tests/performance/productos.js` ([quickstart §13](../../specs/003-gestion-productos/quickstart.md)) | **EJECUTADA** el 2026-11-18 en contenedor (k6 v2.3.0): p50 14,21 ms, p95 168,57 ms, p99 464,36 ms, 17,23 req/s, 0 % de error |
| **Jest Coverage** | Cobertura de líneas, sentencias, funciones y ramas por módulo y capa | QA-04 | `npm run test:coverage` + `npm run calidad:cobertura` | EJECUTADA |
| **ESLint** | Errores de lint, reglas de arquitectura (capas y módulos) | QA-03 | `npm run calidad:lint` | EJECUTADA |
| **ESLint `complexity`** | Complejidad ciclomática por función | QA-03 | `npm run calidad:complejidad` | EJECUTADA |
| **jscpd** | Duplicación de código | QA-03 | `npm run calidad:duplicacion` | EJECUTADA (2,11 %) |
| **Consolidador** (`scripts/calidad/consolidar-calidad.mjs`) | Reúne los resultados reales y los compara con los umbrales | todos | `npm run calidad:resumen` | EJECUTADA |
| SonarQube / SonarCloud | Code smells, bugs, duplicación, complejidad | QA-03 | — | **NO INCORPORADA** |

### Por qué no se incorporó SonarQube/SonarCloud

- **Problema**: medir mantenibilidad con una plataforma de análisis estático.
- **Alternativas**: SonarQube (servidor propio), SonarCloud (servicio en la nube), ESLint + `complexity` + jscpd (herramientas locales).
- **Decisión**: ESLint + `complexity` + jscpd.
- **Justificación**: SonarQube exige un servidor y SonarCloud una cuenta, un token y subir el código a un tercero; para un proyecto académico de un solo equipo eso añade infraestructura y credenciales sin aportar una métrica que ESLint y jscpd no den (errores, complejidad, duplicación). Las reglas de *arquitectura* (capas y módulos) ya las hace cumplir ESLint, que Sonar no verifica.
- **Atributo favorecido**: mantenibilidad del propio entorno de medición (reproducible con un `npm run`).
- **Trade-off**: se pierde el panel histórico, los «code smells» curados y la deuda técnica estimada. Si el proyecto crece o se publica en un repositorio con integración continua, SonarCloud puede incorporarse después sin cambiar la arquitectura.

## E. Documentación

| Herramienta | Uso |
|-------------|-----|
| **OpenAPI** | Contrato REST ([docs/api/openapi.yaml](../api/openapi.yaml)) |
| **C4 en Mermaid** | Contexto y contenedores ([arquitectura/diagramas/](../../arquitectura/diagramas/README.md)) |
| **ADR** | Decisiones arquitectónicas ([arquitectura/decisiones/](../../arquitectura/decisiones/)) |

## F. Qué no se agregó, a propósito

Kubernetes, balanceadores, Redis, Kafka, RabbitMQ, API Gateway, microservicios y varias bases de datos **no forman parte de la arquitectura real** y no se agregaron para «parecer más completo». La disponibilidad se mide con un `GET /salud` y con la tasa de éxito bajo carga ligera; la caché de ADR-005 es una decisión aceptada pero **no implementada**, y Productos no la usa (la gestión siempre lee de la fuente principal).

## G. Trade-offs de la capa de medición

| Decisión | Beneficio | Costo |
|----------|-----------|-------|
| Umbrales explícitos y resultados generados por herramienta | Defendible: nada se escribe a mano | Hay que ejecutar las herramientas para que el estado deje de ser `PENDIENTE` |
| k6 con 5 usuarios virtuales y ~45 s | Reproducible y no destructivo en una máquina local | No dimensiona producción |
| Cobertura sobre todo `backend/src/` pero umbral solo para Productos | No obliga a reescribir pruebas de módulos ya cerrados | Los otros módulos no tienen umbral propio formal |
| Ajv y yaml como dependencias de desarrollo | Permiten validar respuestas reales contra el OpenAPI | Dos dependencias más (solo de desarrollo) |
