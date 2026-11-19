import { randomUUID } from 'node:crypto';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { DatosInvalidos } from '../../../src/modules/productos/dominio/errores';
import { EstadoProducto } from '../../../src/modules/productos/dominio/estado-producto';
import { Producto } from '../../../src/modules/productos/dominio/producto';
import { ProductoRepositorioTypeorm } from '../../../src/modules/productos/infraestructura/producto-repositorio.typeorm';
import { ProductoEntidad } from '../../../src/modules/productos/infraestructura/producto.entidad';

// RF-11 a RF-17 · FR-004, FR-007, FR-010 · research.md §3, §4, §7, §11
describe('Repositorio de productos', () => {
  let ctx: AplicacionDePrueba;
  const ahora = new Date('2026-01-01T12:00:00.000Z');
  const despues = new Date('2026-01-02T12:00:00.000Z');
  const negocioId = randomUUID();

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const repositorio = () =>
    new ProductoRepositorioTypeorm(ctx.dataSource.getRepository(ProductoEntidad));
  const nuevo = (extra: Record<string, unknown> = {}) =>
    Producto.registrar({
      negocioId,
      nombre: 'Pan integral',
      descripcion: 'Masa madre',
      categoria: 'ALIMENTOS',
      precio: '12.50',
      ahora,
      ...extra,
    });

  it('guarda y recupera un producto con todos sus datos', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);

    const guardado = await repositorio().buscarPorId(producto.id);

    expect(guardado?.vista()).toEqual(producto.vista());
    expect(guardado?.vista()).toMatchObject({
      negocioId,
      precio: '12.50',
      estado: 'ACTIVO',
      publicado: false,
    });
    expect(await repositorio().buscarPorId(randomUUID())).toBeNull();
  });

  it('guarda un producto sin precio, descripción ni categoría', async () => {
    const producto = nuevo({ descripcion: null, categoria: null, precio: null });
    await repositorio().guardar(producto);

    const guardado = await repositorio().buscarPorId(producto.id);

    expect(guardado?.precio).toBeNull();
    expect(guardado?.descripcion).toBeNull();
    expect(guardado?.categoria).toBeNull();
  });

  it('dos productos del mismo negocio pueden tener el mismo nombre', async () => {
    await repositorio().guardar(nuevo());
    await repositorio().guardar(nuevo());

    const filas = await ctx.dataSource.query('SELECT 1 FROM productos');
    expect(filas).toHaveLength(2);
  });

  it('guarda y recupera texto Unicode general, no solo Latin-1', async () => {
    const texto = 'Pâtisserie 北京 – Añañau 🍞 €';
    const producto = nuevo({ nombre: texto, descripcion: texto });
    await repositorio().guardar(producto);

    const guardado = await repositorio().buscarPorId(producto.id);

    expect(guardado?.nombre).toBe(texto);
    expect(guardado?.descripcion).toBe(texto);
  });

  it('actualizarCampos modifica solo las columnas indicadas', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);
    const actualizado = nuevo();
    actualizado.actualizar({ nombre: 'Nuevo nombre', precio: '8.00' }, despues);
    const cambios = actualizado.actualizar({ categoria: 'HOGAR' }, despues);

    await repositorio().actualizarCampos(producto.id, { nombre: 'Nuevo nombre' }, despues);
    await repositorio().actualizarCampos(producto.id, cambios, despues);
    await repositorio().actualizarCampos(producto.id, { precio: actualizado.precio }, despues);

    const guardado = await repositorio().buscarPorId(producto.id);
    expect(guardado).toMatchObject({
      nombre: 'Nuevo nombre',
      descripcion: 'Masa madre',
      categoria: 'HOGAR',
      estado: EstadoProducto.ACTIVO,
      publicado: false,
    });
    expect(guardado?.precio?.aTexto()).toBe('8.00');
    expect(guardado?.actualizadoEn).toEqual(despues);
  });

  it('actualizarCampos con cambios vacíos no toca el producto', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);

    await repositorio().actualizarCampos(producto.id, {}, despues);

    expect((await repositorio().buscarPorId(producto.id))?.actualizadoEn).toEqual(ahora);
  });

  it('un campo opcional y el precio pueden volver a nulo', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);

    await repositorio().actualizarCampos(
      producto.id,
      { descripcion: null, categoria: null, precio: null },
      despues,
    );

    const guardado = await repositorio().buscarPorId(producto.id);
    expect(guardado).toMatchObject({ descripcion: null, categoria: null, precio: null });
  });

  it('fijarEstado y fijarPublicacion cambian la fecha solo si el valor cambia', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);

    await repositorio().fijarEstado(producto.id, EstadoProducto.ACTIVO, despues);
    await repositorio().fijarPublicacion(producto.id, false, despues);
    expect((await repositorio().buscarPorId(producto.id))?.actualizadoEn).toEqual(ahora);

    await repositorio().fijarEstado(producto.id, EstadoProducto.DESACTIVADO, despues);
    const desactivado = await repositorio().buscarPorId(producto.id);
    expect(desactivado).toMatchObject({ estado: EstadoProducto.DESACTIVADO, publicado: false });
    expect(desactivado?.actualizadoEn).toEqual(despues);

    await repositorio().fijarPublicacion(producto.id, true, new Date('2026-01-03T12:00:00.000Z'));
    const publicado = await repositorio().buscarPorId(producto.id);
    expect(publicado).toMatchObject({ estado: EstadoProducto.DESACTIVADO, publicado: true });
  });

  it('la base impide publicar un producto sin precio y se traduce a DatosInvalidos (D-2)', async () => {
    const producto = nuevo({ precio: null });
    await repositorio().guardar(producto);

    await expect(repositorio().fijarPublicacion(producto.id, true, despues)).rejects.toBeInstanceOf(
      DatosInvalidos,
    );

    expect((await repositorio().buscarPorId(producto.id))?.publicado).toBe(false);
  });

  it('la base impide quitar el precio a un producto publicado y se traduce a DatosInvalidos (D-2)', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);
    await repositorio().fijarPublicacion(producto.id, true, despues);

    await expect(
      repositorio().actualizarCampos(producto.id, { precio: null }, despues),
    ).rejects.toBeInstanceOf(DatosInvalidos);

    expect((await repositorio().buscarPorId(producto.id))?.precio?.aTexto()).toBe('12.50');
  });

  it.each([
    ['precio cero', "precio = '0'"],
    ['precio mayor al máximo (fuera del rango de numeric(8,2))', "precio = '1000000'"],
    ['estado desconocido', "estado = 'SUSPENDIDO'"],
    ['publicado sin precio', 'publicado = true, precio = NULL'],
  ])('las restricciones de la base rechazan %s', async (_nombre, cambio) => {
    const producto = nuevo();
    await repositorio().guardar(producto);

    await expect(
      ctx.dataSource.query(`UPDATE productos SET ${cambio} WHERE id = $1`, [producto.id]),
    ).rejects.toMatchObject({ code: expect.stringMatching(/^(23514|22003)$/) });
  });

  it('la base no restringe la categoría: conserva una categoría que ya no esté en la lista (A-12)', async () => {
    const producto = nuevo();
    await repositorio().guardar(producto);

    await ctx.dataSource.query(`UPDATE productos SET categoria = 'ANTIGUA' WHERE id = $1`, [
      producto.id,
    ]);

    expect((await repositorio().buscarPorId(producto.id))?.categoria).toBe('ANTIGUA');
  });
});
