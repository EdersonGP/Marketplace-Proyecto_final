import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedor, crearVendedorConNegocio } from '../soporte/negocios';
import { PRODUCTO_VALIDO, filaProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-09 · RF-11, RF-15, RF-16 · FR-001 a FR-007, FR-015, FR-018 · quickstart escenarios 1 a 6
describe('POST /productos', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const registrar = (cookie: string | undefined, cuerpo: unknown) => {
    const peticion = http().post('/productos');
    if (cookie) peticion.set('Cookie', cookie);
    return peticion.send(cuerpo as object);
  };

  it('escenario 1: un Negocio/Vendedor con negocio registra un producto ACTIVO, no publicado y de su negocio', async () => {
    const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

    const res = await registrar(vendedor.cookie, PRODUCTO_VALIDO).expect(201);

    expect(res.body).toEqual({
      id: expect.any(String),
      negocioId: vendedor.negocioId,
      nombre: 'Pan integral',
      descripcion: 'Pan de masa madre',
      categoria: 'ALIMENTOS',
      precio: '12.50',
      estado: 'ACTIVO',
      publicado: false,
    });
    const fila = await filaProducto(ctx, res.body.id);
    expect(fila).toMatchObject({
      negocio_id: vendedor.negocioId,
      estado: 'ACTIVO',
      publicado: false,
    });
    expect(fila.precio).toBe('12.50');
  });

  it('escenario 1: la respuesta no incluye datos del responsable (FR-018)', async () => {
    const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

    const res = await registrar(vendedor.cookie, PRODUCTO_VALIDO).expect(201);

    const texto = JSON.stringify(res.body);
    expect(texto).not.toContain(vendedor.id);
    expect(texto).not.toContain(vendedor.correo);
    expect(res.body).not.toHaveProperty('responsableId');
    expect(res.body).not.toHaveProperty('rol');
  });

  it('escenario 2: con solo el nombre, precio, descripción y categoría quedan en null', async () => {
    const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

    const res = await registrar(vendedor.cookie, { nombre: 'Pan' }).expect(201);

    expect(res.body).toMatchObject({
      nombre: 'Pan',
      precio: null,
      descripcion: null,
      categoria: null,
      estado: 'ACTIVO',
      publicado: false,
    });
  });

  it('escenario 6: dos productos con el mismo nombre en el mismo negocio se crean', async () => {
    const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

    const uno = await registrar(vendedor.cookie, PRODUCTO_VALIDO).expect(201);
    const dos = await registrar(vendedor.cookie, PRODUCTO_VALIDO).expect(201);

    expect(uno.body.id).not.toBe(dos.body.id);
  });

  it.each([
    ['nombre ausente', { descripcion: 'x' }],
    ['nombre vacío', { nombre: '' }],
    ['nombre solo con espacios', { nombre: '   ' }],
    ['nombre de más de 120 caracteres', { nombre: 'a'.repeat(121) }],
    ['descripción de más de 1000 caracteres', { nombre: 'Pan', descripcion: 'a'.repeat(1001) }],
    ['categoría fuera de la lista', { nombre: 'Pan', categoria: 'COMIDA_RAPIDA' }],
    ['precio cero', { nombre: 'Pan', precio: '0' }],
    ['precio negativo', { nombre: 'Pan', precio: '-1' }],
    ['precio con más de 2 decimales', { nombre: 'Pan', precio: '1.234' }],
    ['precio no numérico', { nombre: 'Pan', precio: 'abc' }],
    ['precio sobre el máximo', { nombre: 'Pan', precio: '1000000' }],
    ['precio como número JSON', { nombre: 'Pan', precio: 12.5 }],
    [
      'campo no declarado negocioId',
      { nombre: 'Pan', negocioId: '00000000-0000-4000-8000-000000000000' },
    ],
    ['campo no declarado estado', { nombre: 'Pan', estado: 'DESACTIVADO' }],
    ['campo no declarado publicado', { nombre: 'Pan', publicado: true }],
    ['campo no declarado id', { nombre: 'Pan', id: '00000000-0000-4000-8000-000000000000' }],
  ])('escenario 3: %s → 400 y no se crea el producto', async (_caso, cuerpo) => {
    const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

    const res = await registrar(vendedor.cookie, cuerpo).expect(400);

    expect(res.body.mensaje).toBeDefined();
    expect(await ctx.dataSource.query('SELECT 1 FROM productos')).toHaveLength(0);
  });

  it('escenario 3: un error de dominio indica los campos a corregir', async () => {
    const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

    const res = await registrar(vendedor.cookie, {
      nombre: ' ',
      categoria: 'X',
      precio: '0',
    }).expect(400);

    expect(Object.keys(res.body.errores).sort()).toEqual(['categoria', 'nombre', 'precio']);
  });

  it('escenario 4: sin sesión → 401 indicando que se requiere iniciar sesión', async () => {
    const res = await registrar(undefined, PRODUCTO_VALIDO).expect(401);

    expect(res.body.message ?? res.body.mensaje).toMatch(/sesi/i);
    expect(await ctx.dataSource.query('SELECT 1 FROM productos')).toHaveLength(0);
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'escenario 4: el rol %s → 403 indicando que no tiene permiso',
    async (rol) => {
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      const res = await registrar(usuario.cookie, PRODUCTO_VALIDO).expect(403);

      expect(res.body.message ?? res.body.mensaje).toMatch(/permiso/i);
      expect(await ctx.dataSource.query('SELECT 1 FROM productos')).toHaveLength(0);
    },
  );

  it('escenario 5: un Negocio/Vendedor sin negocio → 403 con evento de motivo PERTENENCIA', async () => {
    const vendedor = await crearVendedor(ctx, 'sin-negocio@ejemplo.com');

    await registrar(vendedor.cookie, PRODUCTO_VALIDO).expect(403);

    expect(await ctx.dataSource.query('SELECT 1 FROM productos')).toHaveLength(0);
    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuario_id).toBe(vendedor.id);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'REGISTRAR_PRODUCTO',
      motivo: 'PERTENENCIA',
    });
  });
});
