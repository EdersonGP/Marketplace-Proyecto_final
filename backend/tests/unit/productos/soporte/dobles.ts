import { NegocioDelActor } from '../../../../src/modules/productos/aplicacion/puertos/negocio-del-actor';
import { ProductoRepositorio } from '../../../../src/modules/productos/aplicacion/puertos/producto-repositorio';
import { EstadoProducto } from '../../../../src/modules/productos/dominio/estado-producto';
import { CambiosProducto, Producto } from '../../../../src/modules/productos/dominio/producto';

export { AuditoriaEnMemoria } from '../../usuarios/soporte/dobles';

export class ProductoRepositorioMemoria implements ProductoRepositorio {
  readonly productos = new Map<string, Producto>();

  async guardar(producto: Producto): Promise<void> {
    this.productos.set(producto.id, producto);
  }

  async buscarPorId(id: string): Promise<Producto | null> {
    return this.productos.get(id) ?? null;
  }

  /** El objeto en memoria ya refleja los cambios aplicados por el dominio. */
  async actualizarCampos(_id: string, _cambios: CambiosProducto, _ahora: Date): Promise<void> {
    return;
  }

  async fijarEstado(id: string, estado: EstadoProducto, ahora: Date): Promise<void> {
    this.productos.get(id)?.cambiarEstado(estado, ahora);
  }

  async fijarPublicacion(id: string, publicado: boolean, ahora: Date): Promise<void> {
    this.productos.get(id)?.cambiarPublicacion(publicado, ahora);
  }
}

/** Negocio de cada usuario, fijado por la prueba. */
export class NegocioDelActorFijo implements NegocioDelActor {
  constructor(private readonly negocios: Record<string, string> = {}) {}

  async obtenerNegocioId(usuarioId: string): Promise<string | null> {
    return this.negocios[usuarioId] ?? null;
  }
}
