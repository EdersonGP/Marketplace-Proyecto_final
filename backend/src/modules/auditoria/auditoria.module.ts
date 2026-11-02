import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { REGISTRO_EVENTOS_SEGURIDAD } from './aplicacion/puertos/registro-eventos-seguridad';
import { EventoSeguridadEntidad } from './infraestructura/evento-seguridad.entidad';
import { RegistroEventosSeguridadTypeorm } from './infraestructura/registro-eventos-seguridad.typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([EventoSeguridadEntidad])],
  providers: [{ provide: REGISTRO_EVENTOS_SEGURIDAD, useClass: RegistroEventosSeguridadTypeorm }],
  exports: [REGISTRO_EVENTOS_SEGURIDAD],
})
export class AuditoriaModule {}
