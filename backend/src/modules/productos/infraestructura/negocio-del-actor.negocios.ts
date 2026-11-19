import { Injectable } from '@nestjs/common';
import { ObtenerNegocioDelResponsable } from '../../negocios';
import { NegocioDelActor } from '../aplicacion/puertos/negocio-del-actor';

/** Adaptador del puerto NegocioDelActor sobre el contrato público del módulo Negocios. */
@Injectable()
export class NegocioDelActorNegocios implements NegocioDelActor {
  constructor(private readonly obtenerNegocio: ObtenerNegocioDelResponsable) {}

  obtenerNegocioId(usuarioId: string): Promise<string | null> {
    return this.obtenerNegocio.ejecutar(usuarioId);
  }
}
