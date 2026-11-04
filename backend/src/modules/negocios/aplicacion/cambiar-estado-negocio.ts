import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { NegocioNoEncontrado } from '../dominio/errores';
import { EstadoNegocio } from '../dominio/estado-negocio';
import { VistaPublicaNegocio } from '../dominio/negocio';
import { actorConNegocio, exigirPermiso } from './acceso-negocio';
import { NegocioRepositorio } from './puertos/negocio-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-07 · RF-09 · FR-005, FR-008, FR-013. El responsable fija el estado de su negocio (ACTIVO o
 * DESACTIVADO). Pedir el estado actual no cambia nada ni falla.
 */
export class CambiarEstadoNegocio {
  constructor(
    private readonly negocios: NegocioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    negocioId: string;
    estado: unknown;
  }): Promise<VistaPublicaNegocio> {
    const ahora = this.reloj.ahora();
    await exigirPermiso({
      actor: await actorConNegocio(entrada.actor, this.negocios),
      operacion: Operacion.CAMBIAR_ESTADO_NEGOCIO,
      recurso: { negocioId: entrada.negocioId },
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });

    const negocio = await this.negocios.buscarPorId(entrada.negocioId);
    if (!negocio) throw new NegocioNoEncontrado();

    // Lanza DatosInvalidos si el valor no es un estado válido.
    negocio.cambiarEstado(entrada.estado, ahora);
    // Se persiste siempre el estado pedido: la lectura anterior pudo quedar desactualizada si otro
    // cambio simultáneo lo modificó, y comparar contra ella dejaría el estado sin escribir.
    await this.negocios.fijarEstado(negocio.id, entrada.estado as EstadoNegocio, ahora);

    const actual = await this.negocios.buscarPorId(negocio.id);
    if (!actual) throw new NegocioNoEncontrado();
    return actual.vistaPublica();
  }
}
