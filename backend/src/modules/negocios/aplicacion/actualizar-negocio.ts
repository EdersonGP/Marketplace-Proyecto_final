import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { NegocioNoEncontrado } from '../dominio/errores';
import { CambiosInformacion, VistaPublicaNegocio } from '../dominio/negocio';
import { actorConNegocio, exigirPermiso } from './acceso-negocio';
import { NegocioRepositorio } from './puertos/negocio-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-06 · RF-07 · FR-006, FR-013. El responsable actualiza la información de su negocio; solo se
 * modifican y persisten los campos enviados. Un negocio ajeno o inexistente se rechaza por igual.
 */
export class ActualizarNegocio {
  constructor(
    private readonly negocios: NegocioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    negocioId: string;
    cambios: CambiosInformacion;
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

    // Lanza DatosInvalidos sin modificar nada si algún dato no es válido.
    const cambios = negocio.actualizarInformacion(entrada.cambios, ahora);
    await this.negocios.actualizarCampos(negocio.id, cambios, ahora);

    // Se relee para devolver también lo que otra edición simultánea haya cambiado en otros campos.
    return ((await this.negocios.buscarPorId(negocio.id)) ?? negocio).vistaPublica();
  }
}
