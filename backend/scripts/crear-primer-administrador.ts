/**
 * Crea el primer Administrador (FR-015). Uso: npm run admin:crear
 * Lee ADMIN_CORREO, ADMIN_CONTRASENA y ADMIN_NOMBRE del entorno. Se rechaza si ya existe uno.
 * Códigos de salida: 0 creado · 1 ya existe un Administrador · 2 datos o configuración inválidos.
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { cargarConfiguracion } from '../src/config/configuracion';
import {
  CrearPrimerAdministrador,
  DatosInvalidos,
  ErrorDeDominio,
  PrimerAdministradorYaExiste,
} from '../src/modules/usuarios';

async function main(): Promise<number> {
  const { primerAdministrador } = cargarConfiguracion();
  if (!primerAdministrador.correo || !primerAdministrador.contrasena) {
    console.error('Defina ADMIN_CORREO y ADMIN_CONTRASENA en el entorno.');
    return 2;
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  try {
    const creado = await app.get(CrearPrimerAdministrador).ejecutar({
      correo: primerAdministrador.correo,
      contrasena: primerAdministrador.contrasena,
      nombreCompleto: primerAdministrador.nombre,
    });
    console.log(`Primer Administrador creado: ${creado.correo}`);
    return 0;
  } catch (error) {
    if (error instanceof PrimerAdministradorYaExiste) {
      console.error(error.message);
      return 1;
    }
    if (error instanceof DatosInvalidos) {
      console.error(`${error.message} ${JSON.stringify(error.campos)}`);
      return 2;
    }
    if (error instanceof ErrorDeDominio) {
      console.error(error.message);
      return 2;
    }
    throw error;
  } finally {
    await app.close();
  }
}

main().then(
  (codigo) => {
    process.exitCode = codigo;
  },
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 3;
  },
);
