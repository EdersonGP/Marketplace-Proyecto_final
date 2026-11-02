import { Body, Controller, Get, Patch, UseFilters, UseGuards } from '@nestjs/common';
import { ActualizarPerfil } from '../aplicacion/actualizar-perfil';
import { ObtenerPerfil } from '../aplicacion/obtener-perfil';
import { Actor } from '../dominio/actor';
import { PerfilDto } from './dto/perfil.dto';
import { FiltroErroresDominio } from './filtro-errores-dominio';
import { GuardiaAutenticacion } from './guardia-autenticacion';
import { ActorActual } from './solicitud-autenticada';

/**
 * Las rutas operan siempre sobre el usuario de la sesión: no existe ninguna con el id de otro
 * usuario (FR-006). Aun así, los casos de uso consultan PoliticaAcceso.
 */
@Controller('usuarios/yo')
@UseFilters(FiltroErroresDominio)
@UseGuards(GuardiaAutenticacion)
export class PerfilController {
  constructor(
    private readonly obtenerPerfil: ObtenerPerfil,
    private readonly actualizarPerfil: ActualizarPerfil,
  ) {}

  /** RF-03 · HU-03 */
  @Get()
  consultar(@ActorActual() actor: Actor) {
    return this.obtenerPerfil.ejecutar({ actor, usuarioId: actor.usuarioId });
  }

  /** RF-03 · HU-03 */
  @Patch()
  modificar(@ActorActual() actor: Actor, @Body() dto: PerfilDto) {
    return this.actualizarPerfil.ejecutar({
      actor,
      usuarioId: actor.usuarioId,
      cambios: { nombreCompleto: dto.nombreCompleto, telefono: dto.telefono },
    });
  }
}
