import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor, Operacion } from '../../usuarios';
import { CambiosInformacion, VistaProducto } from '../dominio/producto';
import { actorConNegocio, buscarProducto, exigirPermiso } from './acceso-producto';
import { NegocioDelActor } from './puertos/negocio-del-actor';
import { ProductoRepositorio } from './puertos/producto-repositorio';
import { Reloj } from './puertos/reloj';

/**
 * HU-10 · RF-12, RF-14, RF-15 · FR-003 a FR-005, FR-008, FR-012, FR-014. El responsable actualiza
 * nombre, descripción, categoría y precio de su producto; solo se modifican y persisten los campos
 * enviados. Un producto ajeno o inexistente se rechaza por igual.
 */
export class ActualizarProducto {
  constructor(
    private readonly productos: ProductoRepositorio,
    private readonly negocios: NegocioDelActor,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    productoId: string;
    cambios: CambiosInformacion;
  }): Promise<VistaProducto> {
    const ahora = this.reloj.ahora();
    const producto = await buscarProducto(this.productos, entrada.productoId);
    await exigirPermiso({
      actor: await actorConNegocio(entrada.actor, this.negocios),
      operacion: Operacion.ACTUALIZAR_PRODUCTO,
      recurso: { negocioId: producto?.negocioId },
      ocurridoEn: ahora,
      auditoria: this.auditoria,
    });

    // Lanza DatosInvalidos sin modificar nada si algún dato no es válido.
    const cambios = producto!.actualizar(entrada.cambios, ahora);
    await this.productos.actualizarCampos(producto!.id, cambios, ahora);

    // Se relee para devolver también lo que otra edición simultánea haya cambiado en otros campos.
    return ((await this.productos.buscarPorId(producto!.id)) ?? producto!).vista();
  }
}
