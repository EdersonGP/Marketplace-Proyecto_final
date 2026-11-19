/**
 * Lista predefinida de categorías (RF-15, decisión D-3 aceptada por el usuario el 2026-11-04).
 * Es una constante del dominio: no hay tabla ni endpoint de categorías, y su gestión queda fuera de
 * la funcionalidad 003. La base no restringe los valores: si la lista cambia, los productos
 * existentes conservan su categoría (A-12).
 */
export const CATEGORIAS_PRODUCTO = [
  'ALIMENTOS',
  'BEBIDAS',
  'ROPA_Y_CALZADO',
  'ELECTRONICA',
  'HOGAR',
  'SALUD_Y_BELLEZA',
  'LIBROS_Y_PAPELERIA',
  'JUGUETES',
  'MASCOTAS',
  'OTROS',
] as const;

export type CategoriaProducto = (typeof CATEGORIAS_PRODUCTO)[number];

export function esCategoriaProducto(valor: unknown): valor is CategoriaProducto {
  return typeof valor === 'string' && (CATEGORIAS_PRODUCTO as readonly string[]).includes(valor);
}
