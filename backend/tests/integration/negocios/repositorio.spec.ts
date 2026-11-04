import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { NegocioRepositorioTypeorm } from '../../../src/modules/negocios/infraestructura/negocio-repositorio.typeorm';
import { NegocioEntidad } from '../../../src/modules/negocios/infraestructura/negocio.entidad';
import { UsuarioYaTieneNegocio } from '../../../src/modules/negocios/dominio/errores';
import { EstadoNegocio } from '../../../src/modules/negocios/dominio/estado-negocio';
import { Negocio } from '../../../src/modules/negocios/dominio/negocio';

// RF-06 · FR-004 · research.md §4, §7, §10
describe('Repositorio de negocios', () => {
  let ctx: AplicacionDePrueba;
  const ahora = new Date('2026-01-01T12:00:00.000Z');
  const despues = new Date('2026-01-02T12:00:00.000Z');

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const repositorio = () =>
    new NegocioRepositorioTypeorm(ctx.dataSource.getRepository(NegocioEntidad));
  const nuevo = (responsableId: string, nombre = 'Tienda') =>
    Negocio.registrar({
      responsableId,
      nombre,
      descripcion: 'Descripción',
      categoria: 'Cat',
      ahora,
    });

  it('guarda y recupera un negocio por id y por responsable', async () => {
    const negocio = nuevo('00000000-0000-4000-8000-000000000001');
    await repositorio().guardar(negocio);

    const porId = await repositorio().buscarPorId(negocio.id);
    const porResponsable = await repositorio().buscarPorResponsable(negocio.responsableId);

    expect(porId?.nombre).toBe('Tienda');
    expect(porId?.estado).toBe(EstadoNegocio.ACTIVO);
    expect(porId?.ubicacion).toBeNull();
    expect(porResponsable?.id).toBe(negocio.id);
    expect(await repositorio().buscarPorId('00000000-0000-4000-8000-0000000000ff')).toBeNull();
    expect(
      await repositorio().buscarPorResponsable('00000000-0000-4000-8000-0000000000ff'),
    ).toBeNull();
  });

  it('un segundo negocio del mismo responsable → UsuarioYaTieneNegocio', async () => {
    const responsable = '00000000-0000-4000-8000-000000000001';
    await repositorio().guardar(nuevo(responsable));

    await expect(repositorio().guardar(nuevo(responsable, 'Otra'))).rejects.toBeInstanceOf(
      UsuarioYaTieneNegocio,
    );

    const filas = await ctx.dataSource.query('SELECT 1 FROM negocios');
    expect(filas).toHaveLength(1);
  });

  it('dos negocios de responsables distintos pueden tener el mismo nombre', async () => {
    await repositorio().guardar(nuevo('00000000-0000-4000-8000-000000000001'));
    await repositorio().guardar(nuevo('00000000-0000-4000-8000-000000000002'));

    const filas = await ctx.dataSource.query('SELECT 1 FROM negocios');
    expect(filas).toHaveLength(2);
  });

  it('actualizarCampos modifica solo las columnas indicadas', async () => {
    const negocio = nuevo('00000000-0000-4000-8000-000000000001');
    await repositorio().guardar(negocio);

    await repositorio().actualizarCampos(negocio.id, { nombre: 'Nuevo nombre' }, despues);
    await repositorio().actualizarCampos(negocio.id, { ubicacion: 'Av. Principal 1' }, despues);
    await repositorio().actualizarCampos(
      negocio.id,
      { estado: EstadoNegocio.DESACTIVADO },
      despues,
    );

    const guardado = await repositorio().buscarPorId(negocio.id);
    expect(guardado).toMatchObject({
      nombre: 'Nuevo nombre',
      descripcion: 'Descripción',
      categoria: 'Cat',
      ubicacion: 'Av. Principal 1',
      estado: EstadoNegocio.DESACTIVADO,
    });
    expect(guardado?.actualizadoEn).toEqual(despues);
  });

  it('actualizarCampos con cambios vacíos no toca el negocio', async () => {
    const negocio = nuevo('00000000-0000-4000-8000-000000000001');
    await repositorio().guardar(negocio);

    await repositorio().actualizarCampos(negocio.id, {}, despues);

    expect((await repositorio().buscarPorId(negocio.id))?.actualizadoEn).toEqual(ahora);
  });

  it('guarda y recupera texto Unicode general, no solo Latin-1', async () => {
    const texto = 'Pâtisserie 北京 – Añañau 🍞 €';
    const negocio = Negocio.registrar({
      responsableId: '00000000-0000-4000-8000-000000000001',
      nombre: texto,
      descripcion: texto,
      ahora,
    });
    await repositorio().guardar(negocio);

    const guardado = await repositorio().buscarPorId(negocio.id);

    expect(guardado?.nombre).toBe(texto);
    expect(guardado?.descripcion).toBe(texto);
  });

  it('un campo opcional puede volver a nulo', async () => {
    const negocio = nuevo('00000000-0000-4000-8000-000000000001');
    await repositorio().guardar(negocio);

    await repositorio().actualizarCampos(negocio.id, { descripcion: null }, despues);

    expect((await repositorio().buscarPorId(negocio.id))?.descripcion).toBeNull();
  });
});
