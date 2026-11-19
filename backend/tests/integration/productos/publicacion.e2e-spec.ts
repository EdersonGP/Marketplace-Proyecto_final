import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-12 · RF-17 · FR-007, FR-010, FR-012, FR-014 · D-1, D-2 · escenarios 20 a 24
describe('PUT /productos/{id}/publicacion', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const publicar = (cookie: string, id: string, cuerpo: unknown) =>
    http()
      .put(`/productos/${id}/publicacion`)
      .set('Cookie', cookie)
      .send(cuerpo as object);
  const consultar = (cookie: string, id: string) =>
    http().get(`/productos/${id}`).set('Cookie', cookie);

  it('escenario 20: publicar un producto con precio → 200 y publicado en la consulta', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const res = await publicar(dueno.cookie, dueno.productoId, { publicado: true }).expect(200);

    expect(res.body.publicado).toBe(true);
    expect((await consultar(dueno.cookie, dueno.productoId)).body.publicado).toBe(true);
  });

  it('escenario 21: publicar un producto sin precio → 400 indicando que falta el precio y sigue no publicado', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { precio: null });

    const res = await publicar(dueno.cookie, dueno.productoId, { publicado: true }).expect(400);

    expect(res.body.errores).toHaveProperty('precio');
    expect((await filaProducto(ctx, dueno.productoId)).publicado).toBe(false);
  });

  it('escenario 22: despublicar, despublicar uno no publicado y publicar uno ya publicado → 200', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { publicado: true });

    const repetida = await publicar(dueno.cookie, dueno.productoId, { publicado: true }).expect(
      200,
    );
    expect(repetida.body.publicado).toBe(true);

    const despublicado = await publicar(dueno.cookie, dueno.productoId, {
      publicado: false,
    }).expect(200);
    expect(despublicado.body.publicado).toBe(false);

    const repetidaDespublicado = await publicar(dueno.cookie, dueno.productoId, {
      publicado: false,
    }).expect(200);
    expect(repetidaDespublicado.body.publicado).toBe(false);
  });

  it('escenario 22: pedir la publicación que ya tiene no cambia la fecha de actualización', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { publicado: true });
    const antes = await filaProducto(ctx, dueno.productoId);
    ctx.reloj.avanzarMinutos(5);

    await publicar(dueno.cookie, dueno.productoId, { publicado: true }).expect(200);

    expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
  });

  it('escenario 22: despublicar no cambia la actividad, la información ni el precio', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { publicado: true });

    const res = await publicar(dueno.cookie, dueno.productoId, { publicado: false }).expect(200);

    expect(res.body).toMatchObject({
      publicado: false,
      estado: 'ACTIVO',
      nombre: 'Pan integral',
      precio: '12.50',
    });
  });

  it('escenario 23: un producto desactivado se publica y queda publicado y desactivado a la vez', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', {
      estado: 'DESACTIVADO',
    });

    const res = await publicar(dueno.cookie, dueno.productoId, { publicado: true }).expect(200);

    expect(res.body).toMatchObject({ publicado: true, estado: 'DESACTIVADO' });
  });

  it.each([
    { publicado: 'true' },
    { publicado: 1 },
    { publicado: null },
    {},
    { publicado: true, extra: 1 },
  ])('escenario 24: un cuerpo inválido (%j) → 400 y la publicación no cambia', async (cuerpo) => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    await publicar(dueno.cookie, dueno.productoId, cuerpo).expect(400);

    expect((await filaProducto(ctx, dueno.productoId)).publicado).toBe(false);
  });

  it('escenario 14: el responsable de A no publica ni despublica el producto de B → 403, B intacto y evento PERTENENCIA', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com', { publicado: true });

    await publicar(a.cookie, b.productoId, { publicado: false }).expect(403);
    const sinPublicar = await crearVendedorConProducto(ctx, 'c@ejemplo.com');
    await publicar(a.cookie, sinPublicar.productoId, { publicado: true }).expect(403);

    expect((await filaProducto(ctx, b.productoId)).publicado).toBe(true);
    expect((await filaProducto(ctx, sinPublicar.productoId)).publicado).toBe(false);
    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO' ORDER BY ocurrido_en, id`,
    );
    expect(eventos).toHaveLength(2);
    expect(eventos[0].usuario_id).toBe(a.id);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CAMBIAR_PUBLICACION_PRODUCTO',
      motivo: 'PERTENENCIA',
    });
  });

  it('escenario 15: inexistente o con identificador inválido → 403, igual que uno ajeno', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');

    const ajeno = await publicar(a.cookie, b.productoId, { publicado: true }).expect(403);
    const inexistente = await publicar(a.cookie, '00000000-0000-4000-8000-000000000000', {
      publicado: true,
    }).expect(403);
    const invalido = await publicar(a.cookie, 'no-es-un-uuid', { publicado: true }).expect(403);

    expect(inexistente.body).toEqual(ajeno.body);
    expect(invalido.body).toEqual(ajeno.body);
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'escenario 16: el rol %s → 403 y la publicación no cambia',
    async (rol) => {
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      await publicar(usuario.cookie, dueno.productoId, { publicado: true }).expect(403);

      expect((await filaProducto(ctx, dueno.productoId)).publicado).toBe(false);
    },
  );

  it('escenario 16: sin sesión → 401', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    await http()
      .put(`/productos/${dueno.productoId}/publicacion`)
      .send({ publicado: true })
      .expect(401);

    expect((await filaProducto(ctx, dueno.productoId)).publicado).toBe(false);
  });
});
