import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConNegocio, filaNegocio } from '../soporte/negocios';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-07 · RF-09 · FR-005, FR-008, FR-009, FR-012, FR-013 · quickstart escenarios 17 a 19 y 23
describe('PUT /negocios/{id}/estado', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const cambiar = (cookie: string, id: string, cuerpo: unknown) =>
    http()
      .put(`/negocios/${id}/estado`)
      .set('Cookie', cookie)
      .send(cuerpo as object);
  const consultar = (cookie: string, id: string) =>
    http().get(`/negocios/${id}`).set('Cookie', cookie);

  it('escenario 17: el responsable desactiva y reactiva su negocio y el estado se refleja en la consulta', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    const desactivar = await cambiar(dueno.cookie, dueno.negocioId, {
      estado: 'DESACTIVADO',
    }).expect(200);
    expect(desactivar.body.estado).toBe('DESACTIVADO');
    expect((await consultar(cliente.cookie, dueno.negocioId)).body.estado).toBe('DESACTIVADO');

    const activar = await cambiar(dueno.cookie, dueno.negocioId, { estado: 'ACTIVO' }).expect(200);
    expect(activar.body.estado).toBe('ACTIVO');
    expect((await consultar(cliente.cookie, dueno.negocioId)).body.estado).toBe('ACTIVO');
  });

  it('escenario 18: pedir el estado que ya tiene → 200 sin cambios', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    const antes = await filaNegocio(ctx, dueno.negocioId);

    const res = await cambiar(dueno.cookie, dueno.negocioId, { estado: 'ACTIVO' }).expect(200);

    expect(res.body.estado).toBe('ACTIVO');
    expect(await filaNegocio(ctx, dueno.negocioId)).toEqual(antes);
  });

  it('escenario 19: un negocio desactivado conserva su información, es consultable y editable', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
      ubicacion: 'Av. Principal 1',
    });
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');
    await cambiar(dueno.cookie, dueno.negocioId, { estado: 'DESACTIVADO' }).expect(200);

    const consulta = await consultar(cliente.cookie, dueno.negocioId).expect(200);
    expect(consulta.body).toMatchObject({
      estado: 'DESACTIVADO',
      nombre: 'Panadería Don Pepe',
      ubicacion: 'Av. Principal 1',
    });
    const edicion = await http()
      .patch(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'Editado en pausa' })
      .expect(200);
    expect(edicion.body).toMatchObject({ nombre: 'Editado en pausa', estado: 'DESACTIVADO' });
  });

  it.each([
    { estado: 'SUSPENDIDO' },
    { estado: '' },
    { estado: 1 },
    { estado: null },
    {},
    { estado: 'ACTIVO', extra: 1 },
  ])('un cuerpo inválido (%j) → 400 y el estado no cambia', async (cuerpo) => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

    await cambiar(dueno.cookie, dueno.negocioId, cuerpo).expect(400);

    expect((await filaNegocio(ctx, dueno.negocioId)).estado).toBe('ACTIVO');
  });

  it('escenario 17: el responsable de A no puede cambiar el estado del negocio de B → 403 con motivo PERTENENCIA', async () => {
    const a = await crearVendedorConNegocio(ctx, 'a@ejemplo.com', { nombre: 'Negocio A' });
    const b = await crearVendedorConNegocio(ctx, 'b@ejemplo.com', { nombre: 'Negocio B' });

    await cambiar(a.cookie, b.negocioId, { estado: 'DESACTIVADO' }).expect(403);

    expect((await filaNegocio(ctx, b.negocioId)).estado).toBe('ACTIVO');
    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuario_id).toBe(a.id);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CAMBIAR_ESTADO_NEGOCIO',
      motivo: 'PERTENENCIA',
    });
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'el rol %s → 403 y el estado no cambia',
    async (rol) => {
      const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      await cambiar(usuario.cookie, dueno.negocioId, { estado: 'DESACTIVADO' }).expect(403);

      expect((await filaNegocio(ctx, dueno.negocioId)).estado).toBe('ACTIVO');
    },
  );

  it('sin sesión → 401', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

    await http()
      .put(`/negocios/${dueno.negocioId}/estado`)
      .send({ estado: 'DESACTIVADO' })
      .expect(401);

    expect((await filaNegocio(ctx, dueno.negocioId)).estado).toBe('ACTIVO');
  });

  it('escenario 23: un negocio inexistente o un id inválido → 403, igual que uno ajeno', async () => {
    const a = await crearVendedorConNegocio(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConNegocio(ctx, 'b@ejemplo.com');

    const ajeno = await cambiar(a.cookie, b.negocioId, { estado: 'DESACTIVADO' }).expect(403);
    const inexistente = await cambiar(a.cookie, '00000000-0000-4000-8000-000000000000', {
      estado: 'DESACTIVADO',
    }).expect(403);
    const invalido = await cambiar(a.cookie, 'no-es-un-uuid', { estado: 'DESACTIVADO' }).expect(
      403,
    );

    expect(inexistente.body).toEqual(ajeno.body);
    expect(invalido.body).toEqual(ajeno.body);
  });
});
