import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Configuracion, cargarConfiguracion } from '../config/configuracion';

/** Opciones comunes a la aplicación y a la CLI de migraciones (T006). */
export function opcionesBaseDatos(config: Configuracion): DataSourceOptions {
  return {
    type: 'postgres',
    host: config.baseDatos.host,
    port: config.baseDatos.puerto,
    username: config.baseDatos.usuario,
    password: config.baseDatos.contrasena,
    database: config.baseDatos.nombre,
    migrations: [join(__dirname, '..', '..', 'migrations', '*.{ts,js}')],
    migrationsTableName: 'migraciones',
  };
}

// La CLI de TypeORM (npm run migration:run) carga este archivo.
export default new DataSource(opcionesBaseDatos(cargarConfiguracion()));
