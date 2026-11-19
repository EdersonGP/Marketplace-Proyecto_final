import { NegocioRepositorio } from './puertos/negocio-repositorio';

/**
 * Contrato público de Negocios para otros módulos (Productos, funcionalidad 003, research.md §1).
 * Devuelve solo el identificador del negocio del que el usuario es responsable, o null. No expone
 * datos del negocio ni del responsable y no consulta el estado del negocio.
 */
export class ObtenerNegocioDelResponsable {
  constructor(private readonly negocios: NegocioRepositorio) {}

  async ejecutar(usuarioId: string): Promise<string | null> {
    const negocio = await this.negocios.buscarPorResponsable(usuarioId);
    return negocio ? negocio.id : null;
  }
}
