import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { Producto, VistaProducto } from '../dominio/producto';
import { actorConNegocio, exigirPermiso } from './acceso-producto';
import { NegocioDelActor } from './puertos/negocio-del-actor';
import { ProductoRepositorio } from './puertos/producto-repositorio';
import { Reloj } from './puertos/reloj';

export interface DatosRegistroProducto {
  nombre: unknown;
  descripcion?: unknown;
  categoria?: unknown;
  precio?: unknown;
}

/**
 * HU-09 · RF-11, RF-15, RF-16 · FR-001 a FR-007. Un Negocio/Vendedor con negocio registra un
 * producto, que queda ACTIVO, no publicado y asociado al negocio de la sesión (nunca al que
 * indique la entrada).
 */
export class RegistrarProducto {
  constructor(
    private readonly productos: ProductoRepositorio,
    private readonly negocios: NegocioDelActor,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    datos: DatosRegistroProducto;
  }): Promise<VistaProducto> {
    const ahora = this.reloj.ahora();
    const actor = await actorConNegocio(entrada.actor, this.negocios);
    await exigirPermiso({
      actor,
      operacion: Operacion.REGISTRAR_PRODUCTO,
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });

    const producto = Producto.registrar({
      negocioId: actor!.negocioId!,
      nombre: entrada.datos.nombre,
      descripcion: entrada.datos.descripcion,
      categoria: entrada.datos.categoria,
      precio: entrada.datos.precio,
      ahora,
    });
    await this.productos.guardar(producto);
    return producto.vista();
  }
}
