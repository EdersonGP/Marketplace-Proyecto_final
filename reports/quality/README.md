# Evidencias de calidad

Resultados **reales** producidos por las herramientas de medición y prueba (ver [docs/calidad/](../../docs/calidad/atributos-de-calidad.md)). Nada de esta carpeta se escribe a mano: cada archivo lo genera un comando `npm run …` de `backend/`. Lo que aún no se ha ejecutado **no tiene archivo** y figura como `PENDIENTE` en el resumen.

| Carpeta | Contenido | Genera | Atributo | Estado actual |
|---------|-----------|--------|----------|---------------|
| `summary/` | `jest-resultados.json` (todas las pruebas), `resumen-calidad.md` / `.json` (matriz con umbral, resultado y estado) | `npm run test:coverage -- --json --outputFile=…` y `npm run calidad:resumen` | todos | Generado |
| `coverage/` | `coverage-summary.json` (Jest), `resumen-cobertura.md` / `.json` (por módulo y capa) | `npm run test:coverage` y `npm run calidad:cobertura` | QA-04 | Generado |
| `maintainability/` | `eslint.json` (errores y reglas de capas/módulos), `complejidad.json` (complejidad ciclomática), `jscpd-report.json` (duplicación) | `npm run calidad:lint`, `calidad:complejidad`, `calidad:duplicacion` | QA-03 | Generados los tres (`eslint.json`, `complejidad.json`, `jscpd-report.json`) |
| `performance/` | `productos-resumen.json` (k6) | `k6 run --summary-export=…` ([quickstart](../../specs/003-gestion-productos/quickstart.md)) | QA-01, QA-06 | Generado (2026-11-18) |
| `security/` | `zap-reporte.json` y `zap-reporte.html` (OWASP ZAP), `zap-consola.log` | procedimiento del quickstart §14 | QA-02 | Generado (2026-11-18) |
| `interoperability/` | `newman-resultados.json` (Postman), `resultado-jest.json` (contrato OpenAPI) | `npm run calidad:postman`, `npm run calidad:interoperabilidad` | QA-05 | Generados |

## Cómo regenerar todo lo posible en local

Desde `backend/`, con PostgreSQL local activo (`npm run bd:local`):

```bash
npm run test:coverage -- --json --outputFile=../reports/quality/summary/jest-resultados.json
npm run calidad:cobertura
npm run calidad:lint
npm run calidad:complejidad
npm run calidad:resumen
```

## Criterio de lectura

- **Umbral**: criterio de aceptación definido de antemano en [docs/calidad/atributos-de-calidad.md](../../docs/calidad/atributos-de-calidad.md).
- **Resultado**: valor medido por la herramienta.
- **Estado**: `PASS` (cumple), `FAIL` (no cumple) o `PENDIENTE` (sin ejecutar). Un `PENDIENTE` nunca debe leerse como `PASS`.
