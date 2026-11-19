/**
 * Resume la cobertura real de Jest por módulo y por capa (QA-04 Testabilidad).
 * Uso: npm run test:coverage && npm run calidad:cobertura
 * Lee reports/quality/coverage/coverage-summary.json y escribe resumen-cobertura.json y .md allí.
 * No inventa valores: si no existe el archivo de entrada, termina con error.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const carpeta = join(raiz, '..', 'reports', 'quality', 'coverage');
const entrada = join(carpeta, 'coverage-summary.json');

if (!existsSync(entrada)) {
  console.error('Falta coverage-summary.json. Ejecute antes: npm run test:coverage');
  process.exit(1);
}

const resumen = JSON.parse(readFileSync(entrada, 'utf8'));
const MEDIDAS = ['lines', 'statements', 'functions', 'branches'];

/** Clasifica un archivo por módulo y capa a partir de su ruta relativa a src/. */
function clasificar(ruta) {
  const rel = relative(join(raiz, 'src'), ruta).split('\\').join('/');
  const m = /^modules\/([^/]+)\/(?:(dominio|aplicacion|infraestructura|presentacion)\/)?/.exec(rel);
  if (m) return { modulo: m[1], capa: m[2] ?? 'modulo' };
  return { modulo: 'transversal', capa: rel.split('/')[0] };
}

const grupos = new Map();
function acumular(clave, archivo) {
  const g = grupos.get(clave) ?? Object.fromEntries(MEDIDAS.map((x) => [x, { total: 0, cubierto: 0 }]));
  for (const x of MEDIDAS) {
    g[x].total += archivo[x].total;
    g[x].cubierto += archivo[x].covered;
  }
  grupos.set(clave, g);
}

for (const [ruta, datos] of Object.entries(resumen)) {
  if (ruta === 'total') continue;
  const { modulo, capa } = clasificar(ruta);
  acumular(`${modulo}`, datos);
  if (modulo !== 'transversal') acumular(`${modulo}/${capa}`, datos);
  else acumular(`transversal/${capa}`, datos);
  if (modulo === 'productos' && (capa === 'dominio' || capa === 'aplicacion')) {
    acumular('productos/dominio+aplicacion', datos);
  }
}

const porcentaje = (x) => (x.total === 0 ? null : Math.round((x.cubierto / x.total) * 10000) / 100);
const filas = [...grupos.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([clave, g]) => ({
    grupo: clave,
    ...Object.fromEntries(MEDIDAS.map((x) => [x, porcentaje(g[x])])),
    lineasTotales: g.lines.total,
  }));
const total = Object.fromEntries(MEDIDAS.map((x) => [x, resumen.total[x].pct]));

writeFileSync(join(carpeta, 'resumen-cobertura.json'), JSON.stringify({ total, grupos: filas }, null, 2));

const fmt = (v) => (v === null ? '—' : `${v} %`);
const md = [
  '# Resumen de cobertura (Jest, medición real)',
  '',
  'Generado por `npm run calidad:cobertura` a partir de `coverage-summary.json`. Cobertura de código de `backend/src/` con las pruebas unitarias, de integración y de concurrencia.',
  '',
  `**Total**: líneas ${fmt(total.lines)} · sentencias ${fmt(total.statements)} · funciones ${fmt(total.functions)} · ramas ${fmt(total.branches)}`,
  '',
  '| Grupo | Líneas | Sentencias | Funciones | Ramas | Líneas totales |',
  '|-------|--------|------------|-----------|-------|----------------|',
  ...filas.map(
    (f) => `| ${f.grupo} | ${fmt(f.lines)} | ${fmt(f.statements)} | ${fmt(f.functions)} | ${fmt(f.branches)} | ${f.lineasTotales} |`,
  ),
  '',
];
writeFileSync(join(carpeta, 'resumen-cobertura.md'), md.join('\n'));
console.log(md.join('\n'));
