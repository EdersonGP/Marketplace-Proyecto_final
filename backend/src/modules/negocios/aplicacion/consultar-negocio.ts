import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { NegocioNoEncontrado } from '../dominio/errores';
import { Negocio, VistaPublicaNegocio } from '../dominio/negocio';
import { exigirPermiso } from './acceso-negocio';
import { NegocioRepositorio } from './puertos/negocio-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-08 · RF-10, RF-08 · FR-009 a FR-012. Cualquier usuario autenticado consulta la información
 * pública de un negocio, también si está desactivado (se muestra su estado). Nunca se expone al
 * responsable.
 */
export class ConsultarNegocio {
  constructor(
    private readonly negocios: NegocioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    negocioId: string;
  }): Promise<VistaPublicaNegocio> {
    await exigirPermiso({
      actor: entrada.actor,
      operacion: Operacion.CONSULTAR_NEGOCIO,
      recurso: { negocioId: entrada.negocioId },
      ocurridoEn: this.reloj.ahora(),
      auditoria: this.auditoria,
    });

    if (!Negocio.esIdValido(entrada.negocioId)) throw new NegocioNoEncontrado();
    const negocio = await this.negocios.buscarPorId(entrada.negocioId);
    if (!negocio) throw new NegocioNoEncontrado();
    return negocio.vistaPublica();
  }
}
