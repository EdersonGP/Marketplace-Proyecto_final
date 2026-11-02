import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Carga backend/.env si existe; las variables ya definidas en el entorno prevalecen.
// (process.loadEnvFile no está disponible dentro del sandbox de Jest.)
try {
  const contenido = readFileSync(join(__dirname, '..', '.env'), 'utf8');
  for (const linea of contenido.split(/\r?\n/)) {
    const coincidencia = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(linea);
    if (coincidencia && !linea.trimStart().startsWith('#') && !(coincidencia[1] in process.env)) {
      process.env[coincidencia[1]] = coincidencia[2];
    }
  }
} catch {
  // Sin .env se usan los valores por defecto o los del entorno.
}

// Las pruebas de integración y concurrencia usan siempre la base de datos de pruebas.
process.env.BD_NOMBRE = process.env.BD_NOMBRE_PRUEBAS ?? 'marketplace_pruebas';
process.env.ENTORNO = process.env.ENTORNO_PRUEBAS ?? 'local';
