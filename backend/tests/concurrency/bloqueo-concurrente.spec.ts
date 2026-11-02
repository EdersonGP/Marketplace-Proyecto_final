import request from 'supertest';
import {
  AplicacionDePrueba,
  REGISTRO_VALIDO,
  crearAplicacion,
} from '../integration/soporte/aplicacion';

// FR-003c · el límite de intentos no se evade con solicitudes simultáneas
describe('Bloqueo temporal con intentos concurrentes', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(async () => {
    await ctx.limpiar();
    await request(ctx.app.getHttpServer()).post('/auth/registro').send(REGISTRO_VALIDO).expect(201);
  });
  afterAll(() => ctx.cerrar());

  const intentar = (correo: string, contrasena: string) =>
    request(ctx.app.getHttpServer()).post('/auth/sesion').send({ correo, contrasena });

  it.each([
    ['registrado', REGISTRO_VALIDO.correo],
    ['no registrado', 'nadie@ejemplo.com'],
  ])('20 fallos simultáneos para un correo %s bloquean el acceso', async (_tipo, correo) => {
    const respuestas = await Promise.all(
      Array.from({ length: 20 }, () => intentar(correo, 'contrasena-incorrecta')),
    );

    expect(respuestas.every((r) => r.status === 401)).toBe(true);
    const filas = await ctx.dataSource.query(
      'SELECT fallos_consecutivos, bloqueado_hasta FROM intentos_acceso WHERE correo = $1',
      [correo],
    );
    expect(filas).toHaveLength(1);
    expect(filas[0].bloqueado_hasta).not.toBeNull();
    // 5 fallos cuentan; los posteriores llegan con el acceso ya bloqueado y no se acumulan.
    expect(filas[0].fallos_consecutivos).toBe(5);
    const bloqueos = await ctx.dataSource.query(
      `SELECT 1 FROM eventos_seguridad WHERE tipo = 'BLOQUEO_TEMPORAL'`,
    );
    expect(bloqueos).toHaveLength(1);
  });

  it('con el acceso bloqueado, la contraseña correcta se rechaza igual', async () => {
    await Promise.all(
      Array.from({ length: 10 }, () => intentar(REGISTRO_VALIDO.correo, 'contrasena-incorrecta')),
    );

    const res = await intentar(REGISTRO_VALIDO.correo, REGISTRO_VALIDO.contrasena);

    expect(res.status).toBe(401);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('inicios de sesión correctos simultáneos no se bloquean entre sí', async () => {
    const respuestas = await Promise.all(
      Array.from({ length: 6 }, () => intentar(REGISTRO_VALIDO.correo, REGISTRO_VALIDO.contrasena)),
    );

    expect(respuestas.map((r) => r.status)).toEqual(Array(6).fill(200));
  });
});
