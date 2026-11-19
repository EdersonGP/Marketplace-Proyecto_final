import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { EstadoProducto } from '../dominio/estado-producto';
import { VistaProducto } from '../dominio/producto';
import { actorConNegocio, buscarProducto, exigirPermiso } from './acceso-producto';
import { NegocioDelActor } from './puertos/negocio-del-actor';
import { ProductoRepositorio } from './puertos/producto-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-11 · RF-13 · FR-006, FR-009, FR-012, FR-014. El responsable fija la actividad de su producto
 * (ACTIVO o DESACTIVADO); pedir la que ya tiene no cambia nada ni falla. No altera la publicación.
 */
export class CambiarEstadoProducto {
  constructor(
    private readonly productos: ProductoRepositorio,
    private readonly negocios: NegocioDelActor,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    productoId: string;
    estado: unknown;
  }): Promise<VistaProducto> {
    const ahora = this.reloj.ahora();
    const producto = await buscarProducto(this.productos, entrada.productoId);
    await exigirPermiso({
      actor: await actorConNegocio(entrada.actor, this.negocios),
      operacion: Operacion.CAMBIAR_ESTADO_PRODUCTO,
      recurso: { negocioId: producto?.negocioId },
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });

    // Lanza DatosInvalidos si el valor no es un estado válido.
    producto!.cambiarEstado(entrada.estado, ahora);
    // Se persiste siempre el valor pedido: la lectura anterior pudo quedar desactualizada si otro
    // cambio simultáneo lo modificó, y comparar contra ella dejaría la actividad sin escribir.
    await this.productos.fijarEstado(producto!.id, entrada.estado as EstadoProducto, ahora);

    const actual = await this.productos.buscarPorId(producto!.id);
    return (actual ?? producto!).vista();
  }
}
