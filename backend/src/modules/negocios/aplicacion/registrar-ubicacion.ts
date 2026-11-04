import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { NegocioNoEncontrado } from '../dominio/errores';
import { VistaPublicaNegocio } from '../dominio/negocio';
import { actorConNegocio, exigirPermiso } from './acceso-negocio';
import { NegocioRepositorio } from './puertos/negocio-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-06 · RF-08 · FR-007, FR-013. El responsable registra, modifica o elimina la ubicación
 * (dirección en texto) de su negocio. No toca la información ni el estado.
 */
export class RegistrarUbicacion {
  constructor(
    private readonly negocios: NegocioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    negocioId: string;
    ubicacion: unknown;
  }): Promise<VistaPublicaNegocio> {
    const ahora = this.reloj.ahora();
    await exigirPermiso({
      actor: await actorConNegocio(entrada.actor, this.negocios),
      operacion: Operacion.ACTUALIZAR_NEGOCIO,
      recurso: { negocioId: entrada.negocioId },
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });

    const negocio = await this.negocios.buscarPorId(entrada.negocioId);
    if (!negocio) throw new NegocioNoEncontrado();

    // Lanza DatosInvalidos y conserva la ubicación anterior si el texto no es válido.
    const cambios = negocio.cambiarUbicacion(entrada.ubicacion, ahora);
    await this.negocios.actualizarCampos(negocio.id, cambios, ahora);

    return ((await this.negocios.buscarPorId(negocio.id)) ?? negocio).vistaPublica();
  }
}
