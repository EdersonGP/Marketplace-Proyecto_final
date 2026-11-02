import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CONFIGURACION } from '../config/configuracion.module';
import { Configuracion } from '../config/configuracion';
import { opcionesBaseDatos } from './data-source';

/** Base de datos única compartida por los módulos del monolito (ADR-001). */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [CONFIGURACION],
      useFactory: (config: Configuracion) => ({
        ...opcionesBaseDatos(config),
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class BaseDatosModule {}
