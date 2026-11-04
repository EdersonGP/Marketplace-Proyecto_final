import { Module } from '@nestjs/common';
import { ConfiguracionModule } from './config/configuracion.module';
import { BaseDatosModule } from './infraestructura/base-datos.module';
import { AuditoriaModule } from './modules/auditoria';
import { NegociosModule } from './modules/negocios';
import { UsuariosModule } from './modules/usuarios';

@Module({
  imports: [ConfiguracionModule, BaseDatosModule, AuditoriaModule, UsuariosModule, NegociosModule],
})
export class AppModule {}
