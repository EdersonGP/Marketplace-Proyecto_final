/**
 * Servidor PostgreSQL local para desarrollo y pruebas, sin Docker (usa embedded-postgres).
 * Uso: npm run bd:local   (déjelo corriendo en una terminal; Ctrl+C lo detiene).
 * Los datos quedan en backend/.pgdata (ignorado por git).
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(join(raiz, '.env'));
} catch {
  // Sin .env se usan los valores por defecto.
}

const directorio = join(raiz, '.pgdata');
const servidor = new EmbeddedPostgres({
  databaseDir: directorio,
  user: process.env.BD_USUARIO ?? 'marketplace',
  password: process.env.BD_CONTRASENA ?? '',
  port: Number(process.env.BD_PUERTO ?? 5432),
  persistent: true,
});

if (!existsSync(join(directorio, 'PG_VERSION'))) await servidor.initialise();
await servidor.start();
console.log(
  `PostgreSQL local escuchando en el puerto ${process.env.BD_PUERTO ?? 5432}. Ctrl+C para detener.`,
);

const detener = async () => {
  await servidor.stop();
  process.exit(0);
};
process.on('SIGINT', () => void detener());
process.on('SIGTERM', () => void detener());
