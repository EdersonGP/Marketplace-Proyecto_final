import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configurarAplicacion } from './compartido/configurar-aplicacion';
import { cargarConfiguracion } from './config/configuracion';

async function arrancar(): Promise<void> {
  const config = cargarConfiguracion();
  const app = await NestFactory.create(AppModule);
  configurarAplicacion(app, config);
  await app.listen(config.puerto);
}

void arrancar();
