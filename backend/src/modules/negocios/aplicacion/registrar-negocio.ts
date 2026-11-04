import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { UsuarioYaTieneNegocio } from '../dominio/errores';
import { Negocio, VistaPublicaNegocio } from '../dominio/negocio';
import { exigirPermiso } from './acceso-negocio';
import { NegocioRepositorio } from './puertos/negocio-repositorio';
import { Reloj } from './puertos/reloj';

export interface DatosRegistroNegocio {
  nombre: unknown;
  descripcion?: unknown;
  categoria?: unknown;
  horarioAtencion?: unknown;
  contacto?: unknown;
}

/**
 * HU-05 · RF-06 · FR-001 a FR-005. Un Negocio/Vendedor registra su negocio, que queda ACTIVO y
 * asociado a su usuario. Un usuario tiene como máximo un negocio.
 */
export class RegistrarNegocio {
  constructor(
    private readonly negocios: NegocioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    datos: DatosRegistroNegocio;
  }): Promise<VistaPublicaNegocio> {
    const ahora = this.reloj.ahora();
    await exigirPermiso({
      actor: entrada.actor,
      operacion: Operacion.REGISTRAR_NEGOCIO,
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });
    const responsableId = entrada.actor!.usuarioId;

    if (await this.negocios.buscarPorResponsable(responsableId)) {
      throw new UsuarioYaTieneNegocio();
    }

    const negocio = Negocio.registrar({ responsableId, ...entrada.datos, ahora });
    // Si dos solicitudes simultáneas pasan la comprobación anterior, la unicidad de la base decide.
    await this.negocios.guardar(negocio);
    return negocio.vistaPublica();
  }
}
