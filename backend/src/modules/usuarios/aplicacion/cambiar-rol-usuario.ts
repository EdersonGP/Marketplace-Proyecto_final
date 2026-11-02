import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor } from '../dominio/actor';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
  UltimoAdministrador,
  UsuarioNoEncontrado,
} from '../dominio/errores';
import { MotivoRechazo, TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Operacion, PoliticaAcceso } from '../dominio/politica-acceso';
import { Rol, esRol } from '../dominio/rol';
import { Usuario } from '../dominio/usuario';
import { Reloj } from './puertos/reloj';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

/**
 * HU-04 · RF-04, RF-96 · FR-011, FR-014, FR-014b. Solo un Administrador asigna roles; no puede
 * cambiar el suyo ni dejar al sistema sin Administradores. El rol nuevo rige desde la siguiente
 * solicitud del afectado porque ValidarSesion lee el rol vigente en cada una.
 */
export class CambiarRolUsuario {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    usuarioId: string;
    rol: unknown;
  }): Promise<{ id: string; rol: Rol }> {
    const ahora = this.reloj.ahora();
    const { actor } = entrada;

    const decision = PoliticaAcceso.permitir(actor, Operacion.CAMBIAR_ROL, {
      usuarioId: entrada.usuarioId,
    });
    if (!decision.permitido) {
      await this.rechazar(actor, ahora, decision.motivo, {});
      throw decision.motivo === MotivoRechazo.SIN_SESION
        ? new SesionInvalida()
        : new AccesoDenegado(decision.motivo);
    }

    if (!esRol(entrada.rol)) throw new DatosInvalidos({ rol: 'El rol no es válido.' });
    if (!Usuario.esIdValido(entrada.usuarioId)) throw new UsuarioNoEncontrado();

    try {
      const { rolAnterior, rolNuevo } = await this.usuarios.cambiarRol(
        entrada.usuarioId,
        entrada.rol,
        ahora,
      );
      await this.auditoria.registrar({
        tipo: TipoEventoSeguridad.ROL_CAMBIADO,
        usuarioId: actor!.usuarioId,
        ocurridoEn: ahora,
        detalle: { usuarioAfectado: entrada.usuarioId, rolAnterior, rolNuevo },
      });
      return { id: entrada.usuarioId, rol: rolNuevo };
    } catch (error) {
      if (error instanceof UltimoAdministrador) {
        await this.rechazar(actor, ahora, MotivoRechazo.ROL, { razon: 'ULTIMO_ADMINISTRADOR' });
      }
      throw error;
    }
  }

  private rechazar(
    actor: Actor | undefined,
    ocurridoEn: Date,
    motivo: MotivoRechazo,
    extra: Record<string, unknown>,
  ): Promise<void> {
    return this.auditoria.registrar({
      tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
      usuarioId: actor?.usuarioId ?? null,
      ocurridoEn,
      detalle: { operacion: Operacion.CAMBIAR_ROL, motivo, ...extra },
    });
  }
}
