import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AuditoriaModule,
  REGISTRO_EVENTOS_SEGURIDAD,
  RegistroEventosSeguridad,
} from '../auditoria';
import { NegociosModule } from '../negocios';
import { UsuariosModule } from '../usuarios';
import { ActualizarProducto } from './aplicacion/actualizar-producto';
import { CambiarEstadoProducto } from './aplicacion/cambiar-estado-producto';
import { CambiarPublicacionProducto } from './aplicacion/cambiar-publicacion-producto';
import { ConsultarProducto } from './aplicacion/consultar-producto';
import { NEGOCIO_DEL_ACTOR, NegocioDelActor } from './aplicacion/puertos/negocio-del-actor';
import {
  PRODUCTO_REPOSITORIO,
  ProductoRepositorio,
} from './aplicacion/puertos/producto-repositorio';
import { RELOJ, Reloj } from './aplicacion/puertos/reloj';
import { RegistrarProducto } from './aplicacion/registrar-producto';
import { NegocioDelActorNegocios } from './infraestructura/negocio-del-actor.negocios';
import { ProductoRepositorioTypeorm } from './infraestructura/producto-repositorio.typeorm';
import { ProductoEntidad } from './infraestructura/producto.entidad';
import { RelojSistema } from './infraestructura/reloj-sistema';
import { ProductosController } from './presentacion/productos.controller';

const DEPENDENCIAS = [PRODUCTO_REPOSITORIO, NEGOCIO_DEL_ACTOR, RELOJ, REGISTRO_EVENTOS_SEGURIDAD];

@Module({
  imports: [
    TypeOrmModule.forFeature([ProductoEntidad]),
    UsuariosModule,
    NegociosModule,
    AuditoriaModule,
  ],
  controllers: [ProductosController],
  providers: [
    { provide: RELOJ, useClass: RelojSistema },
    { provide: PRODUCTO_REPOSITORIO, useClass: ProductoRepositorioTypeorm },
    { provide: NEGOCIO_DEL_ACTOR, useClass: NegocioDelActorNegocios },
    {
      provide: RegistrarProducto,
      inject: DEPENDENCIAS,
      useFactory: (
        productos: ProductoRepositorio,
        negocios: NegocioDelActor,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new RegistrarProducto(productos, negocios, reloj, auditoria),
    },
    {
      provide: ConsultarProducto,
      inject: DEPENDENCIAS,
      useFactory: (
        productos: ProductoRepositorio,
        negocios: NegocioDelActor,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new ConsultarProducto(productos, negocios, reloj, auditoria),
    },
    {
      provide: ActualizarProducto,
      inject: DEPENDENCIAS,
      useFactory: (
        productos: ProductoRepositorio,
        negocios: NegocioDelActor,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new ActualizarProducto(productos, negocios, reloj, auditoria),
    },
    {
      provide: CambiarEstadoProducto,
      inject: DEPENDENCIAS,
      useFactory: (
        productos: ProductoRepositorio,
        negocios: NegocioDelActor,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new CambiarEstadoProducto(productos, negocios, reloj, auditoria),
    },
    {
      provide: CambiarPublicacionProducto,
      inject: DEPENDENCIAS,
      useFactory: (
        productos: ProductoRepositorio,
        negocios: NegocioDelActor,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new CambiarPublicacionProducto(productos, negocios, reloj, auditoria),
    },
  ],
})
export class ProductosModule {}
