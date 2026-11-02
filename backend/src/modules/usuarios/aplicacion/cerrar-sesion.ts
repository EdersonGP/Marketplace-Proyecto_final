import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor } from '../dominio/actor';
import { AccesoDenegado, SesionInvalida } from '../dominio/errores';
import { MotivoRechazo, TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Operacion, PoliticaAcceso } from '../dominio/politica-acceso';
import { huellaDeIdentificador } from '../dominio/sesion';
import { Reloj } from './puertos/reloj';
import { SesionRepositorio } from './puertos/sesion-repositorio';

/** HU-02 · RF-02 · FR-003, FR-006. Solo se cierra la sesión propia; la política decide. */
export class CerrarSesion {
  constructor(
    private readonly sesiones: SesionRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: { actor: Actor; identificador: string }): Promise<void> {
    const ahora = this.reloj.ahora();
    const huella = huellaDeIdentificador(entrada.identificador);
    const sesion = await this.sesiones.buscarPorHuella(huella);

    const decision = PoliticaAcceso.permitir(entrada.actor, Operacion.CERRAR_SESION, {
      usuarioId: sesion?.usuarioId,
    });
    if (!decision.permitido) {
      await this.auditoria.registrar({
        tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
        usuarioId: entrada.actor.usuarioId,
        ocurridoEn: ahora,
        detalle: { operacion: Operacion.CERRAR_SESION, motivo: decision.motivo },
      });
      throw decision.motivo === MotivoRechazo.SIN_SESION
        ? new SesionInvalida()
        : new AccesoDenegado(decision.motivo);
    }

    sesion!.cerrar(ahora);
    await this.sesiones.actualizar(sesion!);
    await this.auditoria.registrar({
      tipo: TipoEventoSeguridad.SESION_CERRADA,
      usuarioId: entrada.actor.usuarioId,
      ocurridoEn: ahora,
      detalle: { sesion: huella.slice(0, 8) },
    });
  }
}
