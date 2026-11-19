import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { Actor, ActorActual, GuardiaAutenticacion, GuardiaRoles, Rol, Roles } from '../../usuarios';
import { ActualizarProducto } from '../aplicacion/actualizar-producto';
import { CambiarEstadoProducto } from '../aplicacion/cambiar-estado-producto';
import { CambiarPublicacionProducto } from '../aplicacion/cambiar-publicacion-producto';
import { ConsultarProducto } from '../aplicacion/consultar-producto';
import { RegistrarProducto } from '../aplicacion/registrar-producto';
import { ActualizarProductoDto } from './dto/actualizar-producto.dto';
import { EstadoProductoDto } from './dto/estado-producto.dto';
import { PublicacionProductoDto } from './dto/publicacion-producto.dto';
import { RegistroProductoDto } from './dto/registro-producto.dto';
import { FiltroErroresProducto } from './filtro-errores-producto';

/**
 * Las guardias son solo la primera barrera: cada caso de uso vuelve a consultar la política de
 * acceso con rol y pertenencia (ADR-006). Todas las rutas son del Negocio/Vendedor.
 */
@Controller('productos')
@UseFilters(FiltroErroresProducto)
@Roles(Rol.NEGOCIO_VENDEDOR)
@UseGuards(GuardiaAutenticacion, GuardiaRoles)
export class ProductosController {
  constructor(
    private readonly registrarProducto: RegistrarProducto,
    private readonly consultarProducto: ConsultarProducto,
    private readonly actualizarProducto: ActualizarProducto,
    private readonly cambiarEstadoProducto: CambiarEstadoProducto,
    private readonly cambiarPublicacionProducto: CambiarPublicacionProducto,
  ) {}

  /** RF-11, RF-15, RF-16 · HU-09 */
  @Post()
  @HttpCode(201)
  registrar(@ActorActual() actor: Actor, @Body() dto: RegistroProductoDto) {
    return this.registrarProducto.ejecutar({ actor, datos: dto });
  }

  /** A-8 · FR-013. Consulta de gestión de un producto propio. */
  @Get(':id')
  consultar(@ActorActual() actor: Actor, @Param('id') id: string) {
    return this.consultarProducto.ejecutar({ actor, productoId: id });
  }

  /** RF-12, RF-14, RF-15 · HU-10 */
  @Patch(':id')
  actualizar(
    @ActorActual() actor: Actor,
    @Param('id') id: string,
    @Body() dto: ActualizarProductoDto,
  ) {
    return this.actualizarProducto.ejecutar({ actor, productoId: id, cambios: dto });
  }

  /** RF-13 · HU-11 */
  @Put(':id/estado')
  cambiarEstado(
    @ActorActual() actor: Actor,
    @Param('id') id: string,
    @Body() dto: EstadoProductoDto,
  ) {
    return this.cambiarEstadoProducto.ejecutar({ actor, productoId: id, estado: dto.estado });
  }

  /** RF-17 · HU-12 */
  @Put(':id/publicacion')
  cambiarPublicacion(
    @ActorActual() actor: Actor,
    @Param('id') id: string,
    @Body() dto: PublicacionProductoDto,
  ) {
    return this.cambiarPublicacionProducto.ejecutar({
      actor,
      productoId: id,
      publicado: dto.publicado,
    });
  }
}
