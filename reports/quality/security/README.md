# Seguridad — QA-02 (EJECUTADO el 2026-11-18)

**QA-02.1 (autorización)**: las pruebas de rechazo (sin sesión, rol incorrecto, vendedor sin negocio, producto ajeno,
inexistente, identificador inválido) se ejecutan con Jest + supertest (116/116) y su resultado queda en
`reports/quality/summary/jest-resultados.json`.

**QA-02.2 (análisis dinámico con OWASP ZAP)**: `zap-reporte.json` (y `zap-reporte.html`) es la salida real de
`zap-api-scan.py` de ZAP 2.17.0 (imagen Docker oficial `ghcr.io/zaproxy/zaproxy:stable`). `zap-consola.log` es la consola de esa
ejecución. Los archivos **no se editan a mano**: se regeneran con el procedimiento de la sección «Seguridad» de
[specs/003-gestion-productos/quickstart.md](../../../specs/003-gestion-productos/quickstart.md) y después `npm run calidad:resumen` desde `backend/`.

| Dato | Valor |
|---|---|
| Fecha | 2026-11-18, entre las 19:55 y las 20:00 (hora local); informe generado a las 01:00:31 UTC del 2026-11-19 |
| Herramienta | OWASP ZAP 2.17.0 (`ghcr.io/zaproxy/zaproxy:stable`, en Docker; no es dependencia de npm) |
| Comando | `zap-api-scan.py -t openapi.yaml -f openapi -O http://host.docker.internal:3000 -J zap-reporte.json -r zap-reporte.html -I` |
| Objetivo | Backend compilado local (`http://localhost:3000`, visto desde el contenedor como `host.docker.internal:3000`) con PostgreSQL local; `GET /salud` correcto |
| Alcance | Las 13 rutas de `docs/api/openapi.yaml` (17 URL importadas; 62 rastreadas), análisis básico **sin sesión**; no incluye el comportamiento autenticado |
| Alertas | Alto 0 · Medio 0 · Bajo 0 · Informativas 3 (120 reglas sin alertas) |
| Informativas | «A Client Error response code was returned by the server» (61 instancias, respuestas 4xx de una API sin sesión) · «Non-Storable Content» (5: `/auth/sesion`, `/auth/registro`, `/usuarios/yo`) · «Storable and Cacheable Content» (1: `GET /salud`) |
| Umbral QA-02.2 | 0 alertas de riesgo Alto |
| Estado | **PASS** (0 alertas de riesgo Alto) |

Limitación: es una sola ejecución de un análisis básico sin sesión; no demuestra la ausencia de vulnerabilidades en las rutas protegidas
(que responden 401/403 sin sesión). La autorización se verifica con las pruebas de Jest + supertest (QA-02.1).
