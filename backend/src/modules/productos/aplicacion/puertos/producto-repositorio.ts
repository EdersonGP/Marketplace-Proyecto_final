import { EstadoProducto } from '../../dominio/estado-producto';
import { CambiosProducto, Producto } from '../../dominio/producto';

export interface ProductoRepositorio {
  guardar(producto: Producto): Promise<void>;
  buscarPorId(id: string): Promise<Producto | null>;
  /**
   * Persiste únicamente las columnas indicadas; ediciones simultáneas de otros campos no se pisan.
   * Lanza DatosInvalidos si la base rechaza dejar publicado un producto sin precio.
   */
  actualizarCampos(id: string, cambios: CambiosProducto, ahora: Date): Promise<void>;
  /**
   * Fija la actividad sin depender de una lectura previa: la fecha de actualización solo cambia si
   * el valor realmente cambia.
   */
  fijarEstado(id: string, estado: EstadoProducto, ahora: Date): Promise<void>;
  /**
   * Fija la publicación sin depender de una lectura previa. Lanza DatosInvalidos si la base
   * rechaza publicar un producto sin precio (carrera con quitar el precio).
   */
  fijarPublicacion(id: string, publicado: boolean, ahora: Date): Promise<void>;
}

export const PRODUCTO_REPOSITORIO = Symbol('ProductoRepositorio');
