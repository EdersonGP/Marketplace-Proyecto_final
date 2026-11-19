import { randomUUID } from 'node:crypto';
import { AplicacionDePrueba } from './aplicacion';
import { VendedorDePrueba, crearVendedorConNegocio } from './negocios';

export const PRODUCTO_VALIDO = {
  nombre: 'Pan integral',
  descripcion: 'Pan de masa madre',
  categoria: 'ALIMENTOS',
  precio: '12.50',
};

export interface DatosProductoEnBase {
  nombre?: string;
  descripcion?: string | null;
  categoria?: string | null;
  precio?: string | null;
  estado?: string;
  publicado?: boolean;
}

/** Inserta un producto directamente en la base para el negocio indicado (sin pasar por la API). */
export async function crearProductoEnBase(
  ctx: AplicacionDePrueba,
  negocioId: string,
  datos: DatosProductoEnBase = {},
): Promise<string> {
  const id = randomUUID();
  const producto = {
    ...PRODUCTO_VALIDO,
    estado: 'ACTIVO',
    publicado: false,
    ...datos,
  };
  const ahora = ctx.reloj.ahora();
  await ctx.dataSource.query(
    `INSERT INTO productos
       (id, negocio_id, nombre, descripcion, categoria, precio, estado, publicado,
        creado_en, actualizado_en)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)`,
    [
      id,
      negocioId,
      producto.nombre,
      producto.descripcion,
      producto.categoria,
      producto.precio,
      producto.estado,
      producto.publicado,
      ahora,
    ],
  );
  return id;
}

export interface VendedorConProducto extends VendedorDePrueba {
  productoId: string;
}

/** Crea un Negocio/Vendedor con sesión, su negocio y un producto suyo insertado en la base. */
export async function crearVendedorConProducto(
  ctx: AplicacionDePrueba,
  correo: string,
  datos: DatosProductoEnBase = {},
): Promise<VendedorConProducto> {
  const vendedor = await crearVendedorConNegocio(ctx, correo);
  const productoId = await crearProductoEnBase(ctx, vendedor.negocioId, datos);
  return { ...vendedor, productoId };
}

export async function filaProducto(ctx: AplicacionDePrueba, id: string) {
  const filas = await ctx.dataSource.query('SELECT * FROM productos WHERE id = $1', [id]);
  return filas[0];
}
