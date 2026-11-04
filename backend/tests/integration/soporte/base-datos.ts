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
    const nombre = baseDatos.nombre.replace(/"/g, ''); // viene de la configuración, no de usuarios
    const existe = await admin.query(
      'SELECT pg_encoding_to_char(encoding) AS codificacion FROM pg_database WHERE datname = $1',
      [baseDatos.nombre],
    );
    // La base de pruebas es desechable: si no está en UTF-8 (no guardaría texto Unicode) se recrea.
    if (existe.rowCount !== 0 && existe.rows[0].codificacion !== 'UTF8') {
      await admin.query(`DROP DATABASE "${nombre}"`);
    }
    if (existe.rowCount === 0 || existe.rows[0].codificacion !== 'UTF8') {
      await admin.query(`CREATE DATABASE "${nombre}" ENCODING 'UTF8' TEMPLATE template0`);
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
