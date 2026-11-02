import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { REGISTRO_EVENTOS_SEGURIDAD, RegistroEventosSeguridad } from '../../auditoria';
import { RELOJ, Reloj } from '../aplicacion/puertos/reloj';
import { ValidarSesion } from '../aplicacion/validar-sesion';
import { SesionInvalida } from '../dominio/errores';
import { MotivoRechazo, TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { NOMBRE_COOKIE_SESION, SolicitudAutenticada } from './solicitud-autenticada';

/**
 * Primera barrera (FR-004): exige una sesión válida, renueva su inactividad y deja el actor en
 * la solicitud. Los casos de uso siguen consultando PoliticaAcceso; esta guardia no la sustituye.
 */
@Injectable()
export class GuardiaAutenticacion implements CanActivate {
  constructor(
    private readonly validarSesion: ValidarSesion,
    @Inject(REGISTRO_EVENTOS_SEGURIDAD) private readonly auditoria: RegistroEventosSeguridad,
    @Inject(RELOJ) private readonly reloj: Reloj,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const solicitud = contexto.switchToHttp().getRequest<SolicitudAutenticada>();
    const identificador: string | undefined = solicitud.cookies?.[NOMBRE_COOKIE_SESION];

    try {
      solicitud.actor = await this.validarSesion.ejecutar(identificador);
      solicitud.identificadorSesion = identificador;
      return true;
    } catch (error) {
      if (error instanceof SesionInvalida) {
        await this.auditoria.registrar({
          tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
          usuarioId: null,
          ocurridoEn: this.reloj.ahora(),
          detalle: {
            operacion: `${solicitud.method} ${solicitud.route?.path ?? solicitud.path}`,
            motivo: MotivoRechazo.SIN_SESION,
          },
        });
        // Excepción HTTP estándar: así cualquier módulo que use la guardia responde 401 sin
        // depender del filtro de errores de dominio de Usuarios.
        throw new UnauthorizedException(error.message);
      }
      throw error;
    }
  }
}
