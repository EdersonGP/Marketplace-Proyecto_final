/**
 * Ejecuta la colección Postman de Productos con newman y guarda una evidencia SANEADA (QA-05.2).
 * Uso (con el backend en marcha, base migrada y Administrador creado):
 *   ADMIN_CORREO=... ADMIN_CONTRASENA=... npm run calidad:postman
 * El informe bruto de newman incluye cuerpos de solicitud (contraseñas) y cookies de sesión, por eso
 * se escribe en el directorio temporal, se reduce a estadísticas y resultados por solicitud, y se borra.
 * Requiere newman instalado (npm i -g newman). No inventa resultados: si newman falla, termina con error.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const coleccion = join(raiz, 'docs', 'api', 'postman', 'marketplace-productos.postman_collection.json');
const entorno = join(raiz, 'docs', 'api', 'postman', 'local.postman_environment.json');
const salida = join(raiz, 'reports', 'quality', 'interoperability', 'newman-resultados.json');

const { ADMIN_CORREO, ADMIN_CONTRASENA, BASE_URL } = process.env;
if (!ADMIN_CORREO || !ADMIN_CONTRASENA) {
  console.error('Defina ADMIN_CORREO y ADMIN_CONTRASENA (primer Administrador).');
  process.exit(2);
}

const temporal = mkdtempSync(join(tmpdir(), 'newman-'));
const bruto = join(temporal, 'bruto.json');
try {
  const argumentos = [
    'run', coleccion, '-e', entorno,
    '--env-var', `adminCorreo=${ADMIN_CORREO}`,
    '--env-var', `adminContrasena=${ADMIN_CONTRASENA}`,
    ...(BASE_URL ? ['--env-var', `baseUrl=${BASE_URL}`] : []),
    '-r', 'cli,json', '--reporter-json-export', bruto,
  ];
  // En Windows newman es un .cmd y exige shell; las rutas con espacios deben ir entre comillas.
  const windows = process.platform === 'win32';
  const resultado = spawnSync('newman', windows ? argumentos.map((a) => `"${a}"`) : argumentos, {
    stdio: 'inherit',
    shell: windows,
  });
  if (resultado.error) {
    console.error(`No se pudo ejecutar newman: ${resultado.error.message}`);
    process.exit(2);
  }
  const informe = JSON.parse(readFileSync(bruto, 'utf8'));
  const run = informe.run;
  const saneado = {
    herramienta: 'newman',
    coleccion: informe.collection?.info?.name,
    run: {
      stats: run.stats,
      timings: { started: run.timings?.started, completed: run.timings?.completed },
      failures: (run.failures ?? []).map((f) => ({
        solicitud: f.source?.name,
        prueba: f.error?.test,
        mensaje: f.error?.message,
      })),
    },
    solicitudes: run.executions.map((e) => ({
      nombre: e.item.name,
      metodo: e.request.method,
      ruta: '/' + (e.request.url.path ?? []).join('/'),
      estado: e.response?.code,
      tiempoMs: e.response?.responseTime,
      aserciones: (e.assertions ?? []).map((a) => ({ prueba: a.assertion, fallo: a.error?.message ?? null })),
    })),
  };
  writeFileSync(salida, JSON.stringify(saneado, null, 2));
  const a = saneado.run.stats.assertions;
  console.log(`\nEvidencia saneada guardada en reports/quality/interoperability/newman-resultados.json (aserciones: ${a.total - a.failed}/${a.total}).`);
  // No se usa process.exit aquí: impediría que el bloque finally borre el informe bruto.
  process.exitCode = resultado.status ?? 0;
} finally {
  rmSync(temporal, { recursive: true, force: true });
}
