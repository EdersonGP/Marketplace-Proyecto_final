import { Body, Controller, HttpCode, Param, Put, UseFilters, UseGuards } from '@nestjs/common';
import { CambiarRolUsuario } from '../aplicacion/cambiar-rol-usuario';
import { Actor } from '../dominio/actor';
import { Rol } from '../dominio/rol';
import { CambiarRolDto } from './dto/cambiar-rol.dto';
import { FiltroErroresDominio } from './filtro-errores-dominio';
import { GuardiaAutenticacion } from './guardia-autenticacion';
import { GuardiaRoles } from './guardia-roles';
import { Roles } from './roles.decorator';
import { ActorActual } from './solicitud-autenticada';

@Controller('usuarios')
@UseFilters(FiltroErroresDominio)
export class UsuariosController {
  constructor(private readonly cambiarRolUsuario: CambiarRolUsuario) {}

  /** RF-04, RF-96 · HU-04. La guardia de roles es la primera barrera; el caso de uso decide. */
  @Put(':id/rol')
  @HttpCode(200)
  @Roles(Rol.ADMINISTRADOR)
  @UseGuards(GuardiaAutenticacion, GuardiaRoles)
  cambiarRol(@ActorActual() actor: Actor, @Param('id') id: string, @Body() dto: CambiarRolDto) {
    return this.cambiarRolUsuario.ejecutar({ actor, usuarioId: id, rol: dto.rol });
  }
}
