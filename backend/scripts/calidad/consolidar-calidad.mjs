/**
 * Consolida los resultados REALES de las herramientas en la matriz de calidad (QA-01 a QA-06).
 * Uso: npm run calidad:resumen  (después de ejecutar las herramientas que correspondan)
 *
 * Reglas:
 *  - Los umbrales son los definidos en docs/calidad/atributos-de-calidad.md (mantenerlos en sincronía).
 *  - Si el archivo de evidencia de una métrica no existe, el resultado es PENDIENTE: no se inventa nada.
 *  - Estado: PASS (cumple el umbral) · FAIL (no lo cumple) · PENDIENTE (no se ha ejecutado la herramienta).
 * Salida: reports/quality/summary/resumen-calidad.json y resumen-calidad.md
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const informes = join(raiz, 'reports', 'quality');
const ruta = (...partes) => join(informes, ...partes);
const leer = (...partes) => (existsSync(ruta(...partes)) ? JSON.parse(readFileSync(ruta(...partes), 'utf8')) : null);

const PENDIENTE = { resultado: 'PENDIENTE DE EJECUCIÓN', estado: 'PENDIENTE' };
const juzgar = (valor, cumple, formato) => ({
  resultado: formato(valor),
  estado: cumple(valor) ? 'PASS' : 'FAIL',
});

// ---- Fuentes ----
const k6 = leer('performance', 'productos-resumen.json');
const metrica = (nombre) => k6?.metrics?.[nombre]?.values ?? k6?.metrics?.[nombre] ?? null;
const jest = leer('summary', 'jest-resultados.json');
const cobertura = leer('coverage', 'resumen-cobertura.json');
const eslint = leer('maintainability', 'eslint.json');
const complejidad = leer('maintainability', 'complejidad.json');
const jscpd = leer('maintainability', 'jscpd-report.json');
const zap = leer('security', 'zap-reporte.json');
const newman = leer('interoperability', 'newman-resultados.json');

const archivos = (jest?.testResults ?? []).map((s) => ({
  nombre: s.name.split('\\').join('/'),
  pruebas: s.assertionResults,
}));
const enArchivos = (filtro) => archivos.filter((a) => filtro(a.nombre)).flatMap((a) => a.pruebas);
const esProductos = (n) => /\/tests\/[^/]+\/productos\//.test(n) || /(producto|publicar-frente-a-precio)/.test(n.split('/').pop());
const resumirPruebas = (pruebas) => ({
  total: pruebas.length,
  aprobadas: pruebas.filter((p) => p.status === 'passed').length,
});

// ---- Métricas ----
const filas = [];
const fila = (id, atributo, escenario, herramienta, metricaTexto, umbral, evaluacion, evidencia) =>
  filas.push({ id, atributo, escenario, herramienta, metrica: metricaTexto, umbral, ...evaluacion, evidencia });

const ms = (v) => `${Math.round(v * 100) / 100} ms`;
const pct = (v) => `${Math.round(v * 100) / 100} %`;
const PERF = 'reports/quality/performance/productos-resumen.json';

const dur = metrica('http_req_duration');
fila('QA-01.1', 'Rendimiento', 'Operaciones de Productos con usuarios concurrentes', 'k6', 'Latencia p50', '< 200 ms',
  dur ? juzgar(dur.med, (v) => v < 200, ms) : PENDIENTE, PERF);
fila('QA-01.2', 'Rendimiento', 'Operaciones de Productos con usuarios concurrentes', 'k6', 'Latencia p95', '< 500 ms',
  dur ? juzgar(dur['p(95)'], (v) => v < 500, ms) : PENDIENTE, PERF);
fila('QA-01.3', 'Rendimiento', 'Operaciones de Productos con usuarios concurrentes', 'k6', 'Latencia p99', '< 1000 ms',
  dur?.['p(99)'] !== undefined ? juzgar(dur['p(99)'], (v) => v < 1000, ms) : PENDIENTE, PERF);
const reqs = metrica('http_reqs');
fila('QA-01.4', 'Rendimiento', 'Operaciones de Productos con usuarios concurrentes', 'k6', 'Throughput (con 5 usuarios virtuales)', '≥ 10 req/s',
  reqs ? juzgar(reqs.rate, (v) => v >= 10, (v) => `${Math.round(v * 100) / 100} req/s`) : PENDIENTE, PERF);
const fallos = metrica('http_req_failed');
fila('QA-01.5', 'Rendimiento', 'Operaciones de Productos con usuarios concurrentes', 'k6', 'Tasa de error HTTP', '< 1 %',
  fallos ? juzgar((fallos.value ?? fallos.rate) * 100, (v) => v < 1, pct) : PENDIENTE, PERF);

const productos = resumirPruebas(enArchivos(esProductos));
const rechazos = resumirPruebas(
  enArchivos(esProductos).filter((p) => /(401|403|SIN_SESION|ROL|PERTENENCIA|AccesoDenegado|SesionInvalida|ajeno|inexistente|sin sesión|rechaz)/i.test(p.fullName)),
);
fila('QA-02.1', 'Seguridad', 'Acceso a Productos sin sesión, con rol incorrecto o sobre recursos ajenos', 'Jest + supertest', 'Pruebas de rechazo (401/403) aprobadas',
  '100 % (0 fallos)',
  jest && rechazos.total > 0
    ? juzgar(rechazos, (v) => v.aprobadas === v.total, (v) => `${v.aprobadas}/${v.total} aprobadas`)
    : PENDIENTE, 'reports/quality/summary/jest-resultados.json');
const altas = zap?.site?.flatMap((s) => s.alerts ?? []).filter((a) => Number(a.riskcode) === 3);
fila('QA-02.2', 'Seguridad', 'Análisis básico de la API en ejecución', 'OWASP ZAP', 'Alertas de riesgo Alto', '0',
  altas ? juzgar(altas.length, (v) => v === 0, String) : PENDIENTE, 'reports/quality/security/zap-reporte.json');

const erroresEslint = eslint?.reduce((a, f) => a + f.errorCount, 0);
fila('QA-03.1', 'Mantenibilidad', 'Código del backend', 'ESLint', 'Errores de lint', '0',
  eslint ? juzgar(erroresEslint, (v) => v === 0, String) : PENDIENTE, 'reports/quality/maintainability/eslint.json');
const ilegales = eslint?.flatMap((f) => f.messages).filter((m) => m.ruleId === 'no-restricted-imports').length;
fila('QA-03.2', 'Mantenibilidad', 'Dependencias entre capas y entre módulos', 'ESLint (no-restricted-imports)', 'Importaciones ilegales', '0',
  eslint ? juzgar(ilegales, (v) => v === 0, String) : PENDIENTE, 'reports/quality/maintainability/eslint.json');
const complejas = complejidad?.flatMap((f) =>
  f.messages.filter((m) => m.ruleId === 'complexity').map((m) => ({ archivo: f.filePath.split('\\').join('/'), mensaje: m.message })),
);
const complejasProductos = complejas?.filter((c) => c.archivo.includes('/src/modules/productos/'));
fila('QA-03.3', 'Mantenibilidad', 'Funciones del módulo Productos', 'ESLint (complexity)', 'Funciones con complejidad ciclomática > 10', '0',
  complejas ? juzgar(complejasProductos.length, (v) => v === 0, String) : PENDIENTE, 'reports/quality/maintainability/complejidad.json');
const duplicacion = jscpd?.statistics?.total?.percentage;
fila('QA-03.4', 'Mantenibilidad', 'Código del backend', 'jscpd', 'Duplicación de código', '≤ 3 %',
  duplicacion !== undefined ? juzgar(duplicacion, (v) => v <= 3, pct) : PENDIENTE, 'reports/quality/maintainability/jscpd-report.json');

const grupo = (nombre) => cobertura?.grupos?.find((g) => g.grupo === nombre);
const COB = 'reports/quality/coverage/resumen-cobertura.md';
fila('QA-04.1', 'Testabilidad', 'Módulo Productos', 'Jest Coverage', 'Cobertura de líneas (módulo completo)', '≥ 85 %',
  grupo('productos') ? juzgar(grupo('productos').lines, (v) => v >= 85, pct) : PENDIENTE, COB);
fila('QA-04.2', 'Testabilidad', 'Dominio y aplicación de Productos', 'Jest Coverage', 'Cobertura de líneas (dominio + aplicación)', '≥ 90 %',
  grupo('productos/dominio+aplicacion') ? juzgar(grupo('productos/dominio+aplicacion').lines, (v) => v >= 90, pct) : PENDIENTE, COB);
fila('QA-04.3', 'Testabilidad', 'Dominio y aplicación de Productos', 'Jest Coverage', 'Cobertura de ramas (dominio + aplicación)', '≥ 80 %',
  grupo('productos/dominio+aplicacion') ? juzgar(grupo('productos/dominio+aplicacion').branches, (v) => v >= 80, pct) : PENDIENTE, COB);
fila('QA-04.4', 'Testabilidad', 'Suite completa del backend (unitarias, integración, concurrencia)', 'Jest', 'Pruebas aprobadas', '100 %',
  jest ? juzgar(jest, (j) => j.numFailedTests === 0 && j.numTotalTests > 0, (j) => `${j.numPassedTests}/${j.numTotalTests} aprobadas (${j.numTotalTestSuites} suites)`) : PENDIENTE,
  'reports/quality/summary/jest-resultados.json');

const contrato = resumirPruebas(enArchivos((n) => n.includes('/interoperabilidad/')));
fila('QA-05.1', 'Interoperabilidad', 'Contrato OpenAPI frente a la API real', 'OpenAPI + Jest', 'Pruebas de conformidad aprobadas', '100 %',
  jest && contrato.total > 0 ? juzgar(contrato, (v) => v.aprobadas === v.total, (v) => `${v.aprobadas}/${v.total} aprobadas`) : PENDIENTE,
  'reports/quality/summary/jest-resultados.json');
fila('QA-05.2', 'Interoperabilidad', 'Colección Postman de Productos', 'Postman (newman)', 'Aserciones aprobadas', '100 %',
  newman?.run?.stats?.assertions
    ? juzgar(newman.run.stats.assertions, (v) => v.failed === 0 && v.total > 0, (v) => `${v.total - v.failed}/${v.total} aprobadas`)
    : PENDIENTE, 'reports/quality/interoperability/newman-resultados.json');

const salud = resumirPruebas(enArchivos((n) => n.includes('/compartido/salud')));
fila('QA-06.1', 'Disponibilidad', 'Comprobación de que la API y la base de datos responden', 'Jest + supertest (GET /salud)', 'Pruebas de salud aprobadas', '100 %',
  jest && salud.total > 0 ? juzgar(salud, (v) => v.aprobadas === v.total, (v) => `${v.aprobadas}/${v.total} aprobadas`) : PENDIENTE,
  'reports/quality/summary/jest-resultados.json');
fila('QA-06.2', 'Disponibilidad', 'Solicitudes de Productos durante la prueba de carga', 'k6', 'Solicitudes exitosas', '≥ 99 %',
  fallos ? juzgar((1 - (fallos.value ?? fallos.rate)) * 100, (v) => v >= 99, pct) : PENDIENTE, PERF);

// ---- Salida ----
const cuentas = { PASS: 0, FAIL: 0, PENDIENTE: 0 };
for (const f of filas) cuentas[f.estado]++;
writeFileSync(ruta('summary', 'resumen-calidad.json'), JSON.stringify({ cuentas, filas, productos, complejasEnOtrosModulos: (complejas ?? []).filter((c) => !c.archivo.includes('/src/modules/productos/')) }, null, 2));

const md = [
  '# Resumen de calidad — Marketplace Multivendedor (módulo Productos)',
  '',
  'Generado por `npm run calidad:resumen` a partir de las evidencias de `reports/quality/`. **No se inventan resultados**: lo que no se ha ejecutado figura como `PENDIENTE`. Los umbrales son criterios definidos en [docs/calidad/atributos-de-calidad.md](../../../docs/calidad/atributos-de-calidad.md), no resultados.',
  '',
  `**PASS**: ${cuentas.PASS} · **FAIL**: ${cuentas.FAIL} · **PENDIENTE**: ${cuentas.PENDIENTE}`,
  '',
  '_Solo cuenta las mediciones con escenario QA definido (QA-01 a QA-06)._ No incluye los atributos sin escenario medible (AC-02 Escalabilidad, AC-05 Consistencia, AC-07 Trazabilidad y AC-08 Usabilidad, **PENDIENTE**) ni RNF-09 (respaldo y recuperación, **PENDIENTE / DIFERIDO**), ni el criterio SC-001 de la spec 003 (tiempo de uso por personas, **PENDIENTE** de medición manual). Detalle en [docs/calidad/atributos-de-calidad.md](../../../docs/calidad/atributos-de-calidad.md).',
  '',
  '| ID | Atributo | Escenario | Herramienta | Métrica | Umbral | Resultado | Estado | Evidencia |',
  '|----|----------|-----------|-------------|---------|--------|-----------|--------|-----------|',
  ...filas.map((f) => `| ${f.id} | ${f.atributo} | ${f.escenario} | ${f.herramienta} | ${f.metrica} | ${f.umbral} | ${f.resultado} | **${f.estado}** | \`${f.evidencia}\` |`),
  '',
  '**Alcance de QA-02.2 (OWASP ZAP)**: análisis básico **sin sesión** de las rutas de `docs/api/openapi.yaml`; las rutas protegidas respondieron 401/403 y no se analizaron autenticadas. No es una auditoría de seguridad autenticada completa.',
  '',
];
if (complejas && complejas.length > complejasProductos.length) {
  md.push('## Hallazgos de mantenibilidad fuera de Productos', '');
  for (const c of complejas.filter((x) => !x.archivo.includes('/src/modules/productos/'))) {
    md.push(`- \`${c.archivo.split('/backend/')[1]}\`: ${c.mensaje}`);
  }
  md.push('');
}
writeFileSync(ruta('summary', 'resumen-calidad.md'), md.join('\n'));
console.log(md.join('\n'));
