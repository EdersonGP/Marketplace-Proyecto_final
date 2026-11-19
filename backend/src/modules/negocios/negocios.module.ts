import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AuditoriaModule,
  REGISTRO_EVENTOS_SEGURIDAD,
  RegistroEventosSeguridad,
} from '../auditoria';
import { UsuariosModule } from '../usuarios';
import { NEGOCIO_REPOSITORIO, NegocioRepositorio } from './aplicacion/puertos/negocio-repositorio';
import { RELOJ, Reloj } from './aplicacion/puertos/reloj';
import { ActualizarNegocio } from './aplicacion/actualizar-negocio';
import { CambiarEstadoNegocio } from './aplicacion/cambiar-estado-negocio';
import { ConsultarNegocio } from './aplicacion/consultar-negocio';
import { ObtenerNegocioDelResponsable } from './aplicacion/obtener-negocio-del-responsable';
import { RegistrarNegocio } from './aplicacion/registrar-negocio';
import { RegistrarUbicacion } from './aplicacion/registrar-ubicacion';
import { NegocioRepositorioTypeorm } from './infraestructura/negocio-repositorio.typeorm';
import { NegocioEntidad } from './infraestructura/negocio.entidad';
import { RelojSistema } from './infraestructura/reloj-sistema';
import { NegociosController } from './presentacion/negocios.controller';

@Module({
  imports: [TypeOrmModule.forFeature([NegocioEntidad]), UsuariosModule, AuditoriaModule],
  controllers: [NegociosController],
  providers: [
    { provide: RELOJ, useClass: RelojSistema },
    { provide: NEGOCIO_REPOSITORIO, useClass: NegocioRepositorioTypeorm },
    {
      provide: RegistrarNegocio,
      inject: [NEGOCIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        negocios: NegocioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new RegistrarNegocio(negocios, reloj, auditoria),
    },
    {
      provide: ConsultarNegocio,
      inject: [NEGOCIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        negocios: NegocioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new ConsultarNegocio(negocios, reloj, auditoria),
    },
    {
      provide: ActualizarNegocio,
      inject: [NEGOCIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        negocios: NegocioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new ActualizarNegocio(negocios, reloj, auditoria),
    },
    {
      provide: RegistrarUbicacion,
      inject: [NEGOCIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        negocios: NegocioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new RegistrarUbicacion(negocios, reloj, auditoria),
    },
    {
      provide: ObtenerNegocioDelResponsable,
      inject: [NEGOCIO_REPOSITORIO],
      useFactory: (negocios: NegocioRepositorio) => new ObtenerNegocioDelResponsable(negocios),
    },
    {
      provide: CambiarEstadoNegocio,
      inject: [NEGOCIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        negocios: NegocioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new CambiarEstadoNegocio(negocios, reloj, auditoria),
    },
  ],
  exports: [ObtenerNegocioDelResponsable],
})
export class NegociosModule {}
