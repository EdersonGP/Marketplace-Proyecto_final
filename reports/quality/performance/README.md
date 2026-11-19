# Rendimiento (k6) — EJECUTADO el 2026-11-18

`productos-resumen.json` es la salida de `k6 --summary-export` de la prueba `backend/tests/performance/productos.js`
sobre los 5 endpoints reales de Productos. **No se edita a mano**: se regenera ejecutando k6 y después
`npm run calidad:resumen` desde `backend/` (ver [quickstart §13](../../../specs/003-gestion-productos/quickstart.md)).

**Configuración de la ejecución**: imagen Docker `grafana/k6:latest` (k6 v2.3.0) contra el backend compilado y PostgreSQL locales; 5 usuarios virtuales
(cada uno un vendedor distinto), rampa de 10 s, 30 s sostenidos y 5 s de bajada (45 s); 160 iteraciones, 822 solicitudes (800 de Productos y 22 de preparación), 1441 `checks`.

| QA | Métrica | Umbral | Resultado | Estado |
|---|---|---|---|---|
| QA-01.1 | Latencia p50 | < 200 ms | 14,21 ms | PASS |
| QA-01.2 | Latencia p95 | < 500 ms | 168,57 ms | PASS |
| QA-01.3 | Latencia p99 | < 1000 ms | 464,36 ms | PASS |
| QA-01.4 | Throughput (5 VU) | ≥ 10 req/s | 17,23 req/s | PASS |
| QA-01.5 | Tasa de error HTTP | < 1 % | 0 % (0 de 822) | PASS |
| QA-06.2 | Solicitudes exitosas | ≥ 99 % | 100 % (822 de 822) | PASS |

Son resultados de **una** ejecución local ligera: sirven para detectar regresiones, no para dimensionar producción. Las métricas globales incluyen las 22 solicitudes de preparación (filtradas por `escenario:productos` también cumplen los umbrales).
