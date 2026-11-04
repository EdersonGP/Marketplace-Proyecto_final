import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConNegocio } from '../soporte/negocios';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-08 · RF-10, RF-08 · FR-009 a FR-012 · quickstart escenarios 6 a 9
describe('GET /negocios/{id}', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  it('escenario 6: un Cliente consulta un negocio sin ubicación → 200 con ubicacion null', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    const res = await http()
      .get(`/negocios/${dueno.negocioId}`)
      .set('Cookie', cliente.cookie)
      .expect(200);

    expect(res.body).toEqual({
      id: dueno.negocioId,
      nombre: 'Panadería Don Pepe',
      descripcion: 'Pan artesanal todos los días',
      categoria: 'Alimentos',
      horarioAtencion: 'Lun a Sáb 7:00 a 20:00',
      contacto: '999 111 222',
      ubicacion: null,
      estado: 'ACTIVO',
    });
  });

  it('escenario 6: con ubicación registrada, la consulta la incluye', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
      ubicacion: 'Av. Principal 123',
    });
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    const res = await http()
      .get(`/negocios/${dueno.negocioId}`)
      .set('Cookie', cliente.cookie)
      .expect(200);

    expect(res.body.ubicacion).toBe('Av. Principal 123');
  });

  it('escenario 6: un Negocio/Vendedor con su propio negocio consulta el de otro → 200 (solo lectura)', async () => {
    const a = await crearVendedorConNegocio(ctx, 'a@ejemplo.com', { nombre: 'Negocio A' });
    const b = await crearVendedorConNegocio(ctx, 'b@ejemplo.com', { nombre: 'Negocio B' });

    const res = await http().get(`/negocios/${a.negocioId}`).set('Cookie', b.cookie).expect(200);

    expect(res.body.nombre).toBe('Negocio A');
  });

  it('escenario 7: la información pública no incluye datos del responsable', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    const res = await http()
      .get(`/negocios/${dueno.negocioId}`)
      .set('Cookie', cliente.cookie)
      .expect(200);

    const texto = JSON.stringify(res.body);
    expect(texto).not.toContain(dueno.id);
    expect(texto).not.toContain('dueno@ejemplo.com');
    expect(texto).not.toMatch(/responsable|rol|credencial|NEGOCIO_VENDEDOR/i);
  });

  it('escenario 8: un negocio inexistente o con identificador inválido → 404', async () => {
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    await http()
      .get('/negocios/00000000-0000-4000-8000-000000000000')
      .set('Cookie', cliente.cookie)
      .expect(404);
    await http().get('/negocios/no-es-un-uuid').set('Cookie', cliente.cookie).expect(404);
  });

  it('escenario 9: sin sesión → 401 y queda un evento SIN_SESION', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

    await http().get(`/negocios/${dueno.negocioId}`).expect(401);
    await http().get(`/negocios/${dueno.negocioId}`).set('Cookie', 'sesion=inventada').expect(401);

    const eventos = await ctx.dataSource.query(
      `SELECT detalle FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
    );
    expect(eventos).toHaveLength(2);
    expect(
      eventos.every((e: { detalle: { motivo: string } }) => e.detalle.motivo === 'SIN_SESION'),
    ).toBe(true);
  });

  it('un negocio desactivado sigue siendo consultable con su estado (FR-012)', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
      estado: 'DESACTIVADO',
    });
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    const res = await http()
      .get(`/negocios/${dueno.negocioId}`)
      .set('Cookie', cliente.cookie)
      .expect(200);

    expect(res.body).toMatchObject({ estado: 'DESACTIVADO', nombre: 'Panadería Don Pepe' });
  });
});
