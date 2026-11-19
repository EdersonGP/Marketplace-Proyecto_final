import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// A-8 · A-9 · FR-013, FR-014, FR-018 · quickstart escenarios 7, 15 y 28
describe('GET /productos/{id}', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const consultar = (cookie: string, id: string) =>
    http().get(`/productos/${id}`).set('Cookie', cookie);

  it('escenario 7: el responsable consulta su producto con todos sus datos y estados', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const res = await consultar(dueno.cookie, dueno.productoId).expect(200);

    expect(res.body).toEqual({
      id: dueno.productoId,
      negocioId: dueno.negocioId,
      nombre: 'Pan integral',
      descripcion: 'Pan de masa madre',
      categoria: 'ALIMENTOS',
      precio: '12.50',
      estado: 'ACTIVO',
      publicado: false,
    });
  });

  it('escenario 7: también consulta un producto desactivado, no publicado y publicado', async () => {
    const desactivado = await crearVendedorConProducto(ctx, 'a@ejemplo.com', {
      estado: 'DESACTIVADO',
    });
    const publicado = await crearVendedorConProducto(ctx, 'b@ejemplo.com', { publicado: true });

    const a = await consultar(desactivado.cookie, desactivado.productoId).expect(200);
    const b = await consultar(publicado.cookie, publicado.productoId).expect(200);

    expect(a.body).toMatchObject({ estado: 'DESACTIVADO', publicado: false });
    expect(b.body).toMatchObject({ estado: 'ACTIVO', publicado: true });
  });

  it('escenario 7: un producto sin precio devuelve precio null', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { precio: null });

    const res = await consultar(dueno.cookie, dueno.productoId).expect(200);

    expect(res.body.precio).toBeNull();
  });

  it('escenario 28: la respuesta no incluye responsableId, correo ni rol', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const res = await consultar(dueno.cookie, dueno.productoId).expect(200);

    const texto = JSON.stringify(res.body);
    expect(texto).not.toContain(dueno.id);
    expect(texto).not.toContain(dueno.correo);
    expect(Object.keys(res.body).sort()).toEqual([
      'categoria',
      'descripcion',
      'estado',
      'id',
      'negocioId',
      'nombre',
      'precio',
      'publicado',
    ]);
  });

  it('escenario 14: el responsable de A no consulta el producto de B → 403 con motivo PERTENENCIA', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');

    await consultar(a.cookie, b.productoId).expect(403);

    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuario_id).toBe(a.id);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CONSULTAR_PRODUCTO',
      motivo: 'PERTENENCIA',
    });
  });

  it('escenario 15: inexistente o con identificador inválido → 403, indistinguible de un producto ajeno', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');

    const ajeno = await consultar(a.cookie, b.productoId).expect(403);
    const inexistente = await consultar(a.cookie, '00000000-0000-4000-8000-000000000000').expect(
      403,
    );
    const invalido = await consultar(a.cookie, 'no-es-un-uuid').expect(403);

    expect(inexistente.body).toEqual(ajeno.body);
    expect(invalido.body).toEqual(ajeno.body);
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'escenario 16: el rol %s → 403',
    async (rol) => {
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      await consultar(usuario.cookie, dueno.productoId).expect(403);
    },
  );

  it('sin sesión → 401', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    await http().get(`/productos/${dueno.productoId}`).expect(401);
  });
});
