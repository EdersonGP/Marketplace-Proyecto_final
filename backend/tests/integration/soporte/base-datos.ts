import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { cargarConfiguracion } from '../../../src/config/configuracion';

/** Crea la base de datos de pruebas si no existe (se conecta a la base "postgres"). */
export async function asegurarBaseDatosDePruebas(): Promise<void> {
  const { baseDatos } = cargarConfiguracion();
  const admin = new Client({
    host: baseDatos.host,
    port: baseDatos.puerto,
    user: baseDatos.usuario,
    password: baseDatos.contrasena,
    database: 'postgres',
  });
  await admin.connect();
  try {
    const existe = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      baseDatos.nombre,
    ]);
    if (existe.rowCount === 0) {
      // El nombre proviene de la configuración, no de entrada de usuarios.
      await admin.query(`CREATE DATABASE "${baseDatos.nombre.replace(/"/g, '')}"`);
    }
  } finally {
    await admin.end();
  }
}

/** Aplica las migraciones pendientes sobre la base de pruebas. */
export async function migrar(dataSource: DataSource): Promise<void> {
  await dataSource.runMigrations();
}

/** Vacía todas las tablas de negocio para que cada prueba parta de una base limpia. */
export async function limpiarTablas(dataSource: DataSource): Promise<void> {
  const tablas: { tablename: string }[] = await dataSource.query(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migraciones'`,
  );
  if (tablas.length === 0) return;
  const lista = tablas.map((t) => `"${t.tablename}"`).join(', ');
  await dataSource.query(`TRUNCATE TABLE ${lista} RESTART IDENTITY CASCADE`);
}

export { RelojSimulado } from '../../soporte/reloj-simulado';
