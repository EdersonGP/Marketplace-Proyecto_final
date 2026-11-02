import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REGISTRO_EVENTOS_SEGURIDAD, RegistroEventosSeguridad } from '../../auditoria';
import { RELOJ, Reloj } from '../aplicacion/puertos/reloj';
import { MotivoRechazo, TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Rol } from '../dominio/rol';
import { ROLES_PERMITIDOS } from './roles.decorator';
import { SolicitudAutenticada } from './solicitud-autenticada';

/**
 * Primera barrera por rol (FR-008): rechaza antes de llegar al caso de uso. No lo sustituye:
 * cada caso de uso no público vuelve a consultar PoliticaAcceso (ADR-006).
 * Debe ir después de GuardiaAutenticacion: @UseGuards(GuardiaAutenticacion, GuardiaRoles).
 */
@Injectable()
export class GuardiaRoles implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(REGISTRO_EVENTOS_SEGURIDAD) private readonly auditoria: RegistroEventosSeguridad,
    @Inject(RELOJ) private readonly reloj: Reloj,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const permitidos = this.reflector.getAllAndOverride<Rol[] | undefined>(ROLES_PERMITIDOS, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (!permitidos || permitidos.length === 0) return true;

    const solicitud = contexto.switchToHttp().getRequest<SolicitudAutenticada>();
    const actor = solicitud.actor;
    if (!actor) throw new UnauthorizedException('Se requiere una sesión válida.');
    if (permitidos.includes(actor.rol)) return true;

    await this.auditoria.registrar({
      tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
      usuarioId: actor.usuarioId,
      ocurridoEn: this.reloj.ahora(),
      detalle: {
        operacion: `${solicitud.method} ${solicitud.route?.path ?? solicitud.path}`,
        motivo: MotivoRechazo.ROL,
      },
    });
    throw new ForbiddenException('No tiene permiso para realizar esta operación.');
  }
}
