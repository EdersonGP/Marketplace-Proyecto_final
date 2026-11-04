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
import { ActualizarNegocio } from '../aplicacion/actualizar-negocio';
import { CambiarEstadoNegocio } from '../aplicacion/cambiar-estado-negocio';
import { ConsultarNegocio } from '../aplicacion/consultar-negocio';
import { RegistrarNegocio } from '../aplicacion/registrar-negocio';
import { RegistrarUbicacion } from '../aplicacion/registrar-ubicacion';
import { ActualizarNegocioDto } from './dto/actualizar-negocio.dto';
import { EstadoDto } from './dto/estado.dto';
import { UbicacionDto } from './dto/ubicacion.dto';
import { RegistroNegocioDto } from './dto/registro-negocio.dto';
import { FiltroErroresNegocio } from './filtro-errores-negocio';

/**
 * Las guardias son solo la primera barrera: cada caso de uso vuelve a consultar la política de
 * acceso con rol y pertenencia (ADR-006).
 */
@Controller('negocios')
@UseFilters(FiltroErroresNegocio)
export class NegociosController {
  constructor(
    private readonly registrarNegocio: RegistrarNegocio,
    private readonly consultarNegocio: ConsultarNegocio,
    private readonly actualizarNegocio: ActualizarNegocio,
    private readonly registrarUbicacion: RegistrarUbicacion,
    private readonly cambiarEstadoNegocio: CambiarEstadoNegocio,
  ) {}

  /** RF-06 · HU-05 */
  @Post()
  @HttpCode(201)
  @Roles(Rol.NEGOCIO_VENDEDOR)
  @UseGuards(GuardiaAutenticacion, GuardiaRoles)
  registrar(@ActorActual() actor: Actor, @Body() dto: RegistroNegocioDto) {
    return this.registrarNegocio.ejecutar({ actor, datos: dto });
  }

  /** RF-10, RF-08 · HU-08. Cualquier usuario autenticado, de cualquier rol. */
  @Get(':id')
  @UseGuards(GuardiaAutenticacion)
  consultar(@ActorActual() actor: Actor, @Param('id') id: string) {
    return this.consultarNegocio.ejecutar({ actor, negocioId: id });
  }

  /** RF-07 · HU-06. Solo el responsable del negocio. */
  @Patch(':id')
  @Roles(Rol.NEGOCIO_VENDEDOR)
  @UseGuards(GuardiaAutenticacion, GuardiaRoles)
  actualizar(
    @ActorActual() actor: Actor,
    @Param('id') id: string,
    @Body() dto: ActualizarNegocioDto,
  ) {
    return this.actualizarNegocio.ejecutar({ actor, negocioId: id, cambios: dto });
  }

  /** RF-08 · HU-06. Solo el responsable del negocio. */
  @Put(':id/ubicacion')
  @Roles(Rol.NEGOCIO_VENDEDOR)
  @UseGuards(GuardiaAutenticacion, GuardiaRoles)
  ubicar(@ActorActual() actor: Actor, @Param('id') id: string, @Body() dto: UbicacionDto) {
    return this.registrarUbicacion.ejecutar({ actor, negocioId: id, ubicacion: dto.ubicacion });
  }

  /** RF-09 · HU-07. Solo el responsable del negocio. */
  @Put(':id/estado')
  @Roles(Rol.NEGOCIO_VENDEDOR)
  @UseGuards(GuardiaAutenticacion, GuardiaRoles)
  cambiarEstado(@ActorActual() actor: Actor, @Param('id') id: string, @Body() dto: EstadoDto) {
    return this.cambiarEstadoNegocio.ejecutar({ actor, negocioId: id, estado: dto.estado });
  }
}
