import { EstadoNegocio } from '../../dominio/estado-negocio';
import { CambiosNegocio, Negocio } from '../../dominio/negocio';

export interface NegocioRepositorio {
  /** Lanza UsuarioYaTieneNegocio si el responsable ya tiene un negocio (restricción de unicidad). */
  guardar(negocio: Negocio): Promise<void>;
  buscarPorId(id: string): Promise<Negocio | null>;
  buscarPorResponsable(responsableId: string): Promise<Negocio | null>;
  /** Persiste únicamente las columnas indicadas; ediciones simultáneas de otros campos no se pisan. */
  actualizarCampos(id: string, cambios: CambiosNegocio, ahora: Date): Promise<void>;
  /**
   * Fija el estado sin depender de una lectura previa: la fecha de actualización solo cambia si el
   * estado realmente cambia.
   */
  fijarEstado(id: string, estado: EstadoNegocio, ahora: Date): Promise<void>;
}

export const NEGOCIO_REPOSITORIO = Symbol('NegocioRepositorio');
