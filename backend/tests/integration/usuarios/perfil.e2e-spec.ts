import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearUsuarioConSesion, eventosDe } from '../soporte/usuarios';

// HU-03 · RF-03 · FR-005, FR-006, FR-012 · quickstart escenarios 12 a 14
describe('GET y PATCH /usuarios/yo', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  it('escenario 12: consulta el perfil propio sin credenciales', async () => {
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');

    const res = await http().get('/usuarios/yo').set('Cookie', ana.cookie).expect(200);

    expect(res.body).toEqual({
      id: ana.id,
      correo: 'ana@ejemplo.com',
      nombreCompleto: 'Usuario ana@ejemplo.com',
      telefono: null,
      rol: 'CLIENTE',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/credencial|argon2|contrasena|hash/i);
  });

  it('escenario 13: datos válidos → 200 y el cambio es visible al consultar', async () => {
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');

    const res = await http()
      .patch('/usuarios/yo')
      .set('Cookie', ana.cookie)
      .send({ nombreCompleto: 'Ana María', telefono: '+51 987 654 321' })
      .expect(200);

    expect(res.body).toMatchObject({ nombreCompleto: 'Ana María', telefono: '+51 987 654 321' });
    const consulta = await http().get('/usuarios/yo').set('Cookie', ana.cookie).expect(200);
    expect(consulta.body).toMatchObject({
      nombreCompleto: 'Ana María',
      telefono: '+51 987 654 321',
    });
    const eventos = await eventosDe(ctx, 'PERFIL_ACTUALIZADO');
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuario_id).toBe(ana.id);
  });

  it('escenario 13: datos inválidos → 400 y el perfil no cambia', async () => {
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');

    const res = await http()
      .patch('/usuarios/yo')
      .set('Cookie', ana.cookie)
      .send({ nombreCompleto: '', telefono: 'abc' })
      .expect(400);

    expect(res.body.errores).toHaveProperty('nombreCompleto');
    expect(res.body.errores).toHaveProperty('telefono');
    const consulta = await http().get('/usuarios/yo').set('Cookie', ana.cookie).expect(200);
    expect(consulta.body.nombreCompleto).toBe('Usuario ana@ejemplo.com');
  });

  it.each([
    ['correo', { correo: 'otro@ejemplo.com' }],
    ['rol', { rol: 'ADMINISTRADOR' }],
    ['id', { id: '00000000-0000-4000-8000-000000000000' }],
  ])('el campo %s no es editable aquí → 400 y sin cambios', async (_campo, cuerpo) => {
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');

    await http().patch('/usuarios/yo').set('Cookie', ana.cookie).send(cuerpo).expect(400);

    const filas = await ctx.dataSource.query('SELECT correo, rol FROM usuarios WHERE id = $1', [
      ana.id,
    ]);
    expect(filas[0]).toEqual({ correo: 'ana@ejemplo.com', rol: 'CLIENTE' });
  });

  it('escenario 14: las rutas solo operan sobre el usuario de la sesión', async () => {
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');
    const luis = await crearUsuarioConSesion(ctx, 'luis@ejemplo.com');

    // No existe ruta con id ajeno: /usuarios/<id> no está definida para GET ni PATCH.
    await http().get(`/usuarios/${luis.id}`).set('Cookie', ana.cookie).expect(404);
    await http()
      .patch(`/usuarios/${luis.id}`)
      .set('Cookie', ana.cookie)
      .send({ nombreCompleto: 'X' })
      .expect(404);

    // Y cada sesión ve y modifica únicamente lo suyo.
    const deLuis = await http().get('/usuarios/yo').set('Cookie', luis.cookie).expect(200);
    expect(deLuis.body.id).toBe(luis.id);
    await http()
      .patch('/usuarios/yo')
      .set('Cookie', ana.cookie)
      .send({ nombreCompleto: 'Solo Ana' })
      .expect(200);
    const filas = await ctx.dataSource.query('SELECT nombre_completo FROM usuarios WHERE id = $1', [
      luis.id,
    ]);
    expect(filas[0].nombre_completo).toBe('Usuario luis@ejemplo.com');
  });

  it('sin sesión (o con la sesión vencida o cerrada) → 401', async () => {
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');
    await http().get('/usuarios/yo').expect(401);
    await http().patch('/usuarios/yo').send({ nombreCompleto: 'X' }).expect(401);

    ctx.reloj.avanzarMinutos(31);

    await http().get('/usuarios/yo').set('Cookie', ana.cookie).expect(401);
  });

  it('un cambio de rol se refleja en el perfil en la siguiente consulta', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const ana = await crearUsuarioConSesion(ctx, 'ana@ejemplo.com');
    await http()
      .put(`/usuarios/${ana.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'REPARTIDOR' })
      .expect(200);

    const res = await http().get('/usuarios/yo').set('Cookie', ana.cookie).expect(200);

    expect(res.body.rol).toBe('REPARTIDOR');
  });
});
