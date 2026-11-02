import request from 'supertest';
import { AplicacionDePrueba, REGISTRO_VALIDO, crearAplicacion } from '../soporte/aplicacion';

// HU-02 · RF-02 · FR-003, FR-003b, FR-003c, FR-004 · quickstart escenarios 5 a 11, 15 y 22
describe('POST y DELETE /auth/sesion', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(async () => {
    await ctx.limpiar();
    await request(ctx.app.getHttpServer()).post('/auth/registro').send(REGISTRO_VALIDO).expect(201);
  });
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const credenciales = {
    correo: REGISTRO_VALIDO.correo,
    contrasena: REGISTRO_VALIDO.contrasena,
  };
  const incorrectas = { correo: REGISTRO_VALIDO.correo, contrasena: 'contrasena-incorrecta' };
  const cookieDe = (res: request.Response): string => {
    const cabecera = res.headers['set-cookie'] as unknown as string[] | undefined;
    return (cabecera ?? []).map((c) => c.split(';')[0]).find((c) => c.startsWith('sesion=')) ?? '';
  };
  const iniciar = async () =>
    cookieDe(await http().post('/auth/sesion').send(credenciales).expect(200));
  const protegida = (cookie?: string) => {
    const peticion = http().get('/prueba/protegida');
    return cookie ? peticion.set('Cookie', cookie) : peticion;
  };

  it('escenario 5: credenciales correctas → 200, cookie y acceso a una ruta protegida', async () => {
    const res = await http().post('/auth/sesion').send(credenciales).expect(200);

    expect(res.body).toEqual({ id: expect.any(String), correo: 'ana@ejemplo.com', rol: 'CLIENTE' });
    const cookie = cookieDe(res);
    expect(cookie).toMatch(/^sesion=.{40,}/);
    const acceso = await protegida(cookie).expect(200);
    expect(acceso.body.actor).toMatchObject({ usuarioId: res.body.id, rol: 'CLIENTE' });
  });

  it('el identificador de sesión no aparece en el cuerpo ni se guarda completo en la base', async () => {
    const res = await http().post('/auth/sesion').send(credenciales).expect(200);
    const identificador = cookieDe(res).replace('sesion=', '');

    expect(JSON.stringify(res.body)).not.toContain(identificador);
    const filas = await ctx.dataSource.query('SELECT * FROM sesiones');
    expect(JSON.stringify(filas)).not.toContain(identificador);
    expect(filas[0].huella).toMatch(/^[0-9a-f]{64}$/);
  });

  it('escenario 6: credenciales incorrectas → 401 genérico sin cookie', async () => {
    const res = await http().post('/auth/sesion').send(incorrectas).expect(401);

    expect(cookieDe(res)).toBe('');
    expect(res.body.mensaje).toBeDefined();
  });

  it('escenario 7: cerrar sesión → 204 y la misma cookie deja de ser válida (SC-005)', async () => {
    const cookie = await iniciar();

    await http().delete('/auth/sesion').set('Cookie', cookie).expect(204);

    await protegida(cookie).expect(401);
    await http().delete('/auth/sesion').set('Cookie', cookie).expect(401);
  });

  it('escenario 8: sesión inactiva más de 30 minutos → 401', async () => {
    const cookie = await iniciar();

    ctx.reloj.avanzarMinutos(31);

    await protegida(cookie).expect(401);
  });

  it('escenario 9: una solicitud activa renueva la inactividad', async () => {
    const cookie = await iniciar();

    ctx.reloj.avanzarMinutos(20);
    await protegida(cookie).expect(200);
    ctx.reloj.avanzarMinutos(20); // 40 min desde el inicio de sesión

    await protegida(cookie).expect(200);
  });

  it('escenario 10: 5 fallos seguidos bloquean; la contraseña correcta responde igual; tras 15 min entra', async () => {
    let fallo = await http().post('/auth/sesion').send(incorrectas).expect(401);
    for (let i = 1; i < 5; i++) await http().post('/auth/sesion').send(incorrectas).expect(401);

    const bloqueado = await http().post('/auth/sesion').send(credenciales).expect(401);

    expect(bloqueado.body).toEqual(fallo.body);
    expect(cookieDe(bloqueado)).toBe('');

    ctx.reloj.avanzarMinutos(15);
    fallo = await http().post('/auth/sesion').send(credenciales).expect(200);
    expect(cookieDe(fallo)).not.toBe('');
  });

  it('escenario 11: con un correo no registrado la respuesta es indistinguible, también en el bloqueo', async () => {
    const desconocido = { correo: 'nadie@ejemplo.com', contrasena: 'contrasena-incorrecta' };
    const conocido = await http().post('/auth/sesion').send(incorrectas).expect(401);

    const primero = await http().post('/auth/sesion').send(desconocido).expect(401);
    expect(primero.body).toEqual(conocido.body);
    for (let i = 1; i < 5; i++) await http().post('/auth/sesion').send(desconocido).expect(401);
    const bloqueado = await http()
      .post('/auth/sesion')
      .send({ ...desconocido, contrasena: 'otra-contrasena' })
      .expect(401);

    expect(bloqueado.body).toEqual(conocido.body);
    expect(bloqueado.status).toBe(conocido.status);
  });

  it('escenario 15: rutas protegidas sin sesión o con cookie inventada → 401', async () => {
    await protegida().expect(401);
    await protegida('sesion=valor-inventado').expect(401);
    await http().delete('/auth/sesion').expect(401);
  });

  it('escenario 22: dos inicios crean sesiones independientes; cerrar una no afecta la otra', async () => {
    const a = await iniciar();
    const b = await iniciar();
    expect(a).not.toBe(b);

    await http().delete('/auth/sesion').set('Cookie', a).expect(204);

    await protegida(a).expect(401);
    await protegida(b).expect(200);
  });

  it('un cuerpo de inicio de sesión mal formado → 400', async () => {
    await http().post('/auth/sesion').send({ correo: 'ana@ejemplo.com' }).expect(400);
  });
});
