import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { VistaProducto } from '../dominio/producto';
import { actorConNegocio, buscarProducto, exigirPermiso } from './acceso-producto';
import { NegocioDelActor } from './puertos/negocio-del-actor';
import { ProductoRepositorio } from './puertos/producto-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * A-8 · FR-013. El responsable consulta un producto de su propio negocio con todos sus datos y
 * estados, también si está desactivado o no publicado. Un producto ajeno o inexistente se rechaza
 * igual (A-9).
 */
export class ConsultarProducto {
  constructor(
    private readonly productos: ProductoRepositorio,
    private readonly negocios: NegocioDelActor,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    productoId: string;
  }): Promise<VistaProducto> {
    const producto = await buscarProducto(this.productos, entrada.productoId);
    await exigirPermiso({
      actor: await actorConNegocio(entrada.actor, this.negocios),
      operacion: Operacion.CONSULTAR_PRODUCTO,
      recurso: { negocioId: producto?.negocioId },
      ocurridoEn: this.reloj.ahora(),
      auditoria: this.auditoria,
    });
    return producto!.vista();
  }
}
