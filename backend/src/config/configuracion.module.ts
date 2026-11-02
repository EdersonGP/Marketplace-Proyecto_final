import { Global, Module } from '@nestjs/common';
import { Configuracion, cargarConfiguracion } from './configuracion';

export const CONFIGURACION = Symbol('Configuracion');

@Global()
@Module({
  providers: [{ provide: CONFIGURACION, useFactory: (): Configuracion => cargarConfiguracion() }],
  exports: [CONFIGURACION],
})
export class ConfiguracionModule {}
