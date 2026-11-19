import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { VistaProducto } from '../dominio/producto';
import { actorConNegocio, buscarProducto, exigirPermiso } from './acceso-producto';
import { NegocioDelActor } from './puertos/negocio-del-actor';
import { ProductoRepositorio } from './puertos/producto-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-12 · RF-17 · FR-007, FR-010, FR-012, FR-014 · D-1, D-2. El responsable publica o despublica su
 * producto en el catálogo de su negocio. Publicar exige precio; es independiente de la actividad.
 */
export class CambiarPublicacionProducto {
  constructor(
    private readonly productos: ProductoRepositorio,
    private readonly negocios: NegocioDelActor,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    productoId: string;
    publicado: unknown;
  }): Promise<VistaProducto> {
    const ahora = this.reloj.ahora();
    const producto = await buscarProducto(this.productos, entrada.productoId);
    await exigirPermiso({
      actor: await actorConNegocio(entrada.actor, this.negocios),
      operacion: Operacion.CAMBIAR_PUBLICACION_PRODUCTO,
      recurso: { negocioId: producto?.negocioId },
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });

    // Lanza DatosInvalidos si el valor no es booleano o si se publica sin precio.
    producto!.cambiarPublicacion(entrada.publicado, ahora);
    // Se persiste siempre el valor pedido, sin depender de la lectura previa; la restricción de la
    // base impide dejar publicado un producto sin precio aunque otra solicitud le quite el precio.
    await this.productos.fijarPublicacion(producto!.id, entrada.publicado as boolean, ahora);

    const actual = await this.productos.buscarPorId(producto!.id);
    return (actual ?? producto!).vista();
  }
}
