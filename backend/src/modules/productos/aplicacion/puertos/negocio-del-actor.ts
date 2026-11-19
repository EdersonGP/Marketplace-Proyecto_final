/**
 * Puerto hacia el módulo Negocios: identificador del negocio del que un usuario es responsable.
 * Lo implementa un adaptador de Infraestructura sobre el contrato público de Negocios.
 */
export interface NegocioDelActor {
  obtenerNegocioId(usuarioId: string): Promise<string | null>;
}

export const NEGOCIO_DEL_ACTOR = Symbol('NegocioDelActor');
