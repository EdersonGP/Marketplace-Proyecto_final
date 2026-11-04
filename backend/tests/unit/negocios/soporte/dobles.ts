import { NegocioRepositorio } from '../../../../src/modules/negocios/aplicacion/puertos/negocio-repositorio';
import { UsuarioYaTieneNegocio } from '../../../../src/modules/negocios/dominio/errores';
import { EstadoNegocio } from '../../../../src/modules/negocios/dominio/estado-negocio';
import { CambiosNegocio, Negocio } from '../../../../src/modules/negocios/dominio/negocio';

export { AuditoriaEnMemoria } from '../../usuarios/soporte/dobles';

export class NegocioRepositorioMemoria implements NegocioRepositorio {
  readonly negocios = new Map<string, Negocio>();

  async guardar(negocio: Negocio): Promise<void> {
    if ([...this.negocios.values()].some((n) => n.responsableId === negocio.responsableId)) {
      throw new UsuarioYaTieneNegocio();
    }
    this.negocios.set(negocio.id, negocio);
  }

  async buscarPorId(id: string): Promise<Negocio | null> {
    return this.negocios.get(id) ?? null;
  }

  async buscarPorResponsable(responsableId: string): Promise<Negocio | null> {
    return [...this.negocios.values()].find((n) => n.responsableId === responsableId) ?? null;
  }

  /** El objeto en memoria ya refleja los cambios aplicados por el dominio. */
  async actualizarCampos(_id: string, _cambios: CambiosNegocio, _ahora: Date): Promise<void> {
    return;
  }

  async fijarEstado(id: string, estado: EstadoNegocio, ahora: Date): Promise<void> {
    this.negocios.get(id)?.cambiarEstado(estado, ahora);
  }
}
