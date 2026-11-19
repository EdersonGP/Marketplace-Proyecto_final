# Resumen de calidad — Marketplace Multivendedor (módulo Productos)

Generado por `npm run calidad:resumen` a partir de las evidencias de `reports/quality/`. **No se inventan resultados**: lo que no se ha ejecutado figura como `PENDIENTE`. Los umbrales son criterios definidos en [docs/calidad/atributos-de-calidad.md](../../../docs/calidad/atributos-de-calidad.md), no resultados.

**PASS**: 19 · **FAIL**: 0 · **PENDIENTE**: 0

_Solo cuenta las mediciones con escenario QA definido (QA-01 a QA-06)._ No incluye los atributos sin escenario medible (AC-02 Escalabilidad, AC-05 Consistencia, AC-07 Trazabilidad y AC-08 Usabilidad, **PENDIENTE**) ni RNF-09 (respaldo y recuperación, **PENDIENTE / DIFERIDO**), ni el criterio SC-001 de la spec 003 (tiempo de uso por personas, **PENDIENTE** de medición manual). Detalle en [docs/calidad/atributos-de-calidad.md](../../../docs/calidad/atributos-de-calidad.md).

| ID | Atributo | Escenario | Herramienta | Métrica | Umbral | Resultado | Estado | Evidencia |
|----|----------|-----------|-------------|---------|--------|-----------|--------|-----------|
| QA-01.1 | Rendimiento | Operaciones de Productos con usuarios concurrentes | k6 | Latencia p50 | < 200 ms | 14.21 ms | **PASS** | `reports/quality/performance/productos-resumen.json` |
| QA-01.2 | Rendimiento | Operaciones de Productos con usuarios concurrentes | k6 | Latencia p95 | < 500 ms | 168.57 ms | **PASS** | `reports/quality/performance/productos-resumen.json` |
| QA-01.3 | Rendimiento | Operaciones de Productos con usuarios concurrentes | k6 | Latencia p99 | < 1000 ms | 464.36 ms | **PASS** | `reports/quality/performance/productos-resumen.json` |
| QA-01.4 | Rendimiento | Operaciones de Productos con usuarios concurrentes | k6 | Throughput (con 5 usuarios virtuales) | ≥ 10 req/s | 17.23 req/s | **PASS** | `reports/quality/performance/productos-resumen.json` |
| QA-01.5 | Rendimiento | Operaciones de Productos con usuarios concurrentes | k6 | Tasa de error HTTP | < 1 % | 0 % | **PASS** | `reports/quality/performance/productos-resumen.json` |
| QA-02.1 | Seguridad | Acceso a Productos sin sesión, con rol incorrecto o sobre recursos ajenos | Jest + supertest | Pruebas de rechazo (401/403) aprobadas | 100 % (0 fallos) | 116/116 aprobadas | **PASS** | `reports/quality/summary/jest-resultados.json` |
| QA-02.2 | Seguridad | Análisis básico de la API en ejecución | OWASP ZAP | Alertas de riesgo Alto | 0 | 0 | **PASS** | `reports/quality/security/zap-reporte.json` |
| QA-03.1 | Mantenibilidad | Código del backend | ESLint | Errores de lint | 0 | 0 | **PASS** | `reports/quality/maintainability/eslint.json` |
| QA-03.2 | Mantenibilidad | Dependencias entre capas y entre módulos | ESLint (no-restricted-imports) | Importaciones ilegales | 0 | 0 | **PASS** | `reports/quality/maintainability/eslint.json` |
| QA-03.3 | Mantenibilidad | Funciones del módulo Productos | ESLint (complexity) | Funciones con complejidad ciclomática > 10 | 0 | 0 | **PASS** | `reports/quality/maintainability/complejidad.json` |
| QA-03.4 | Mantenibilidad | Código del backend | jscpd | Duplicación de código | ≤ 3 % | 2.11 % | **PASS** | `reports/quality/maintainability/jscpd-report.json` |
| QA-04.1 | Testabilidad | Módulo Productos | Jest Coverage | Cobertura de líneas (módulo completo) | ≥ 85 % | 99.09 % | **PASS** | `reports/quality/coverage/resumen-cobertura.md` |
| QA-04.2 | Testabilidad | Dominio y aplicación de Productos | Jest Coverage | Cobertura de líneas (dominio + aplicación) | ≥ 90 % | 100 % | **PASS** | `reports/quality/coverage/resumen-cobertura.md` |
| QA-04.3 | Testabilidad | Dominio y aplicación de Productos | Jest Coverage | Cobertura de ramas (dominio + aplicación) | ≥ 80 % | 96.23 % | **PASS** | `reports/quality/coverage/resumen-cobertura.md` |
| QA-04.4 | Testabilidad | Suite completa del backend (unitarias, integración, concurrencia) | Jest | Pruebas aprobadas | 100 % | 802/802 aprobadas (56 suites) | **PASS** | `reports/quality/summary/jest-resultados.json` |
| QA-05.1 | Interoperabilidad | Contrato OpenAPI frente a la API real | OpenAPI + Jest | Pruebas de conformidad aprobadas | 100 % | 12/12 aprobadas | **PASS** | `reports/quality/summary/jest-resultados.json` |
| QA-05.2 | Interoperabilidad | Colección Postman de Productos | Postman (newman) | Aserciones aprobadas | 100 % | 84/84 aprobadas | **PASS** | `reports/quality/interoperability/newman-resultados.json` |
| QA-06.1 | Disponibilidad | Comprobación de que la API y la base de datos responden | Jest + supertest (GET /salud) | Pruebas de salud aprobadas | 100 % | 4/4 aprobadas | **PASS** | `reports/quality/summary/jest-resultados.json` |
| QA-06.2 | Disponibilidad | Solicitudes de Productos durante la prueba de carga | k6 | Solicitudes exitosas | ≥ 99 % | 100 % | **PASS** | `reports/quality/performance/productos-resumen.json` |

**Alcance de QA-02.2 (OWASP ZAP)**: análisis básico **sin sesión** de las rutas de `docs/api/openapi.yaml`; las rutas protegidas respondieron 401/403 y no se analizaron autenticadas. No es una auditoría de seguridad autenticada completa.

## Hallazgos de mantenibilidad fuera de Productos

- `src/modules/usuarios/dominio/politica-acceso.ts`: Static method 'permitir' has a complexity of 33. Maximum allowed is 10.
