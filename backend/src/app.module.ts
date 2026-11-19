import { Module } from '@nestjs/common';
import { SaludController } from './compartido/salud.controller';
import { ConfiguracionModule } from './config/configuracion.module';
import { BaseDatosModule } from './infraestructura/base-datos.module';
import { AuditoriaModule } from './modules/auditoria';
import { NegociosModule } from './modules/negocios';
import { ProductosModule } from './modules/productos';
import { UsuariosModule } from './modules/usuarios';

@Module({
  imports: [
    ConfiguracionModule,
    BaseDatosModule,
    AuditoriaModule,
    UsuariosModule,
    NegociosModule,
    ProductosModule,
  ],
  controllers: [SaludController],
})
export class AppModule {}
