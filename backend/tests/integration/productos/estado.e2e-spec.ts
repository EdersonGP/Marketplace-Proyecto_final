import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-11 · RF-13 · FR-006, FR-009, FR-012, FR-014 · escenarios 17 a 19 y 23
describe('PUT /productos/{id}/estado', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const cambiar = (cookie: string, id: string, cuerpo: unknown) =>
    http()
      .put(`/productos/${id}/estado`)
      .set('Cookie', cookie)
      .send(cuerpo as object);
  const consultar = (cookie: string, id: string) =>
    http().get(`/productos/${id}`).set('Cookie', cookie);

  it('escenario 17: el responsable desactiva y reactiva su producto y el estado se refleja en la consulta', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const desactivar = await cambiar(dueno.cookie, dueno.productoId, {
      estado: 'DESACTIVADO',
    }).expect(200);
    expect(desactivar.body.estado).toBe('DESACTIVADO');
    expect((await consultar(dueno.cookie, dueno.productoId)).body.estado).toBe('DESACTIVADO');

    const activar = await cambiar(dueno.cookie, dueno.productoId, { estado: 'ACTIVO' }).expect(200);
    expect(activar.body.estado).toBe('ACTIVO');
    expect((await consultar(dueno.cookie, dueno.productoId)).body.estado).toBe('ACTIVO');
  });

  it('escenario 18: pedir el estado que ya tiene → 200 sin cambios (ni fecha de actualización)', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    const antes = await filaProducto(ctx, dueno.productoId);
    ctx.reloj.avanzarMinutos(5);

    const res = await cambiar(dueno.cookie, dueno.productoId, { estado: 'ACTIVO' }).expect(200);

    expect(res.body.estado).toBe('ACTIVO');
    expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
  });

  it('escenario 23: cambiar la actividad no altera la publicación, la información ni el precio', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { publicado: true });

    const desactivado = await cambiar(dueno.cookie, dueno.productoId, {
      estado: 'DESACTIVADO',
    }).expect(200);
    expect(desactivado.body).toMatchObject({
      estado: 'DESACTIVADO',
      publicado: true,
      nombre: 'Pan integral',
      precio: '12.50',
      categoria: 'ALIMENTOS',
    });

    const activado = await cambiar(dueno.cookie, dueno.productoId, { estado: 'ACTIVO' }).expect(
      200,
    );
    expect(activado.body).toMatchObject({ estado: 'ACTIVO', publicado: true });
  });

  it.each([
    { estado: 'SUSPENDIDO' },
    { estado: '' },
    { estado: 1 },
    { estado: null },
    {},
    { estado: 'ACTIVO', extra: 1 },
  ])('escenario 19: un cuerpo inválido (%j) → 400 y el estado no cambia', async (cuerpo) => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    await cambiar(dueno.cookie, dueno.productoId, cuerpo).expect(400);

    expect((await filaProducto(ctx, dueno.productoId)).estado).toBe('ACTIVO');
  });

  it('escenario 14: el responsable de A no cambia el estado del producto de B → 403, B intacto y evento PERTENENCIA', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');

    await cambiar(a.cookie, b.productoId, { estado: 'DESACTIVADO' }).expect(403);

    expect((await filaProducto(ctx, b.productoId)).estado).toBe('ACTIVO');
    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuario_id).toBe(a.id);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CAMBIAR_ESTADO_PRODUCTO',
      motivo: 'PERTENENCIA',
    });
  });

  it('escenario 15: inexistente o con identificador inválido → 403, igual que uno ajeno', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');

    const ajeno = await cambiar(a.cookie, b.productoId, { estado: 'DESACTIVADO' }).expect(403);
    const inexistente = await cambiar(a.cookie, '00000000-0000-4000-8000-000000000000', {
      estado: 'DESACTIVADO',
    }).expect(403);
    const invalido = await cambiar(a.cookie, 'no-es-un-uuid', { estado: 'DESACTIVADO' }).expect(
      403,
    );

    expect(inexistente.body).toEqual(ajeno.body);
    expect(invalido.body).toEqual(ajeno.body);
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'escenario 16: el rol %s → 403 y el estado no cambia',
    async (rol) => {
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      await cambiar(usuario.cookie, dueno.productoId, { estado: 'DESACTIVADO' }).expect(403);

      expect((await filaProducto(ctx, dueno.productoId)).estado).toBe('ACTIVO');
    },
  );

  it('escenario 16: sin sesión → 401', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    await http()
      .put(`/productos/${dueno.productoId}/estado`)
      .send({ estado: 'DESACTIVADO' })
      .expect(401);

    expect((await filaProducto(ctx, dueno.productoId)).estado).toBe('ACTIVO');
  });
});
