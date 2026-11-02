import request from 'supertest';
import { ObtenerPerfil } from '../../../src/modules/usuarios/aplicacion/obtener-perfil';
import { AccesoDenegado } from '../../../src/modules/usuarios/dominio/errores';
import { Rol } from '../../../src/modules/usuarios/dominio/rol';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';

// FR-013, FR-012 · quickstart escenario 21 · T062 (auditoría de que no se filtran secretos)
describe('Eventos de seguridad', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const CONTRASENA = 'contrasena-valida';
  const INCORRECTA = 'contrasena-incorrecta';
  const http = () => request(ctx.app.getHttpServer());

  async function recorrerTodosLosFlujos() {
    const respuestas: request.Response[] = [];
    const guardar = async (peticion: request.Test): Promise<request.Response> => {
      const res = await peticion;
      respuestas.push(res);
      return res;
    };
    const cookieDe = (res: request.Response) =>
      (res.headers['set-cookie'] as unknown as string[])
        .map((c) => c.split(';')[0])
        .find((c) => c.startsWith('sesion='))!;

    const registro = (correo: string) =>
      guardar(
        http()
          .post('/auth/registro')
          .send({ correo, contrasena: CONTRASENA, nombreCompleto: 'Persona' }),
      );
    const login = (correo: string, contrasena = CONTRASENA) =>
      guardar(http().post('/auth/sesion').send({ correo, contrasena }));

    const ana = (await registro('ana@ejemplo.com')).body;
    const luis = (await registro('luis@ejemplo.com')).body;
    const admin = (await registro('admin@ejemplo.com')).body;
    await ctx.dataSource.query(`UPDATE usuarios SET rol = 'ADMINISTRADOR' WHERE id = $1`, [
      admin.id,
    ]);

    const cookieAna = cookieDe(await login('ana@ejemplo.com'));
    const cookieAdmin = cookieDe(await login('admin@ejemplo.com'));
    const cookieLuis = cookieDe(await login('luis@ejemplo.com'));

    await guardar(http().get('/usuarios/yo').set('Cookie', cookieAna));
    await guardar(
      http().patch('/usuarios/yo').set('Cookie', cookieAna).send({ nombreCompleto: 'Ana Pérez' }),
    );
    await guardar(http().get('/usuarios/yo')); // SIN_SESION
    await guardar(
      http().put(`/usuarios/${luis.id}/rol`).set('Cookie', cookieAna).send({ rol: 'CLIENTE' }),
    ); // ROL
    await guardar(
      http().put(`/usuarios/${luis.id}/rol`).set('Cookie', cookieAdmin).send({ rol: 'REPARTIDOR' }),
    ); // ROL_CAMBIADO

    // PERTENENCIA: perfil ajeno, directamente en el caso de uso (las rutas no aceptan id ajeno).
    await expect(
      ctx.app
        .get(ObtenerPerfil)
        .ejecutar({ actor: { usuarioId: ana.id, rol: Rol.CLIENTE }, usuarioId: luis.id }),
    ).rejects.toBeInstanceOf(AccesoDenegado);

    await login('ana@ejemplo.com', INCORRECTA); // CREDENCIALES con usuario
    await login('nadie@ejemplo.com', INCORRECTA); // CREDENCIALES sin usuario
    for (let i = 0; i < 5; i++) await login('luis@ejemplo.com', INCORRECTA); // el 5.º bloquea
    await guardar(http().delete('/auth/sesion').set('Cookie', cookieAna)); // SESION_CERRADA

    return {
      respuestas,
      cookies: [cookieAna, cookieAdmin, cookieLuis],
      ids: { ana: ana.id, luis: luis.id, admin: admin.id },
    };
  }

  it('escenario 21: se generan eventos con usuario (si existe), fecha y hora para cada acción', async () => {
    const { ids } = await recorrerTodosLosFlujos();

    const eventos: {
      tipo: string;
      usuario_id: string | null;
      ocurrido_en: Date;
      detalle: Record<string, unknown>;
    }[] = await ctx.dataSource.query('SELECT * FROM eventos_seguridad ORDER BY ocurrido_en, id');
    const tipos = new Set(eventos.map((e) => e.tipo));
    expect([...tipos].sort()).toEqual(
      [
        'ACCESO_RECHAZADO',
        'BLOQUEO_TEMPORAL',
        'PERFIL_ACTUALIZADO',
        'ROL_CAMBIADO',
        'SESION_CERRADA',
        'SESION_INICIADA',
        'USUARIO_REGISTRADO',
      ].sort(),
    );

    // Fecha y hora siempre presentes (RF-99).
    expect(
      eventos.every((e) => e.ocurrido_en instanceof Date && !isNaN(e.ocurrido_en.getTime())),
    ).toBe(true);

    // Motivos de rechazo: credenciales, sin sesión, rol y pertenencia.
    const motivos = new Set(
      eventos.filter((e) => e.tipo === 'ACCESO_RECHAZADO').map((e) => e.detalle.motivo),
    );
    expect([...motivos].sort()).toEqual(['CREDENCIALES', 'PERTENENCIA', 'ROL', 'SIN_SESION']);

    // Usuario responsable cuando existe; nulo cuando no.
    const sinUsuarioConocido = eventos.filter(
      (e) => e.tipo === 'ACCESO_RECHAZADO' && e.usuario_id === null,
    );
    expect(sinUsuarioConocido.length).toBeGreaterThanOrEqual(2); // sin sesión + correo inexistente
    const registrados = eventos.filter((e) => e.tipo === 'USUARIO_REGISTRADO');
    expect(registrados.map((e) => e.usuario_id).sort()).toEqual(
      [ids.ana, ids.luis, ids.admin].sort(),
    );
    expect(eventos.find((e) => e.tipo === 'ROL_CAMBIADO')?.usuario_id).toBe(ids.admin);
    expect(eventos.find((e) => e.tipo === 'PERFIL_ACTUALIZADO')?.usuario_id).toBe(ids.ana);
    expect(eventos.find((e) => e.tipo === 'SESION_CERRADA')?.usuario_id).toBe(ids.ana);
    expect(eventos.find((e) => e.tipo === 'BLOQUEO_TEMPORAL')?.usuario_id).toBe(ids.luis);
  });

  it('FR-012: ni los eventos, ni las respuestas, ni la base exponen contraseñas, hashes o identificadores de sesión', async () => {
    const { respuestas, cookies } = await recorrerTodosLosFlujos();
    const identificadores = cookies.map((c) => c.replace('sesion=', ''));

    const eventos = JSON.stringify(await ctx.dataSource.query('SELECT * FROM eventos_seguridad'));
    const sesiones = JSON.stringify(await ctx.dataSource.query('SELECT * FROM sesiones'));
    const publico = respuestas
      .map(
        (r) => JSON.stringify(r.body) + JSON.stringify({ ...r.headers, 'set-cookie': undefined }),
      )
      .join('\n');

    for (const secreto of [CONTRASENA, INCORRECTA, '$argon2']) {
      expect(eventos).not.toContain(secreto);
      expect(publico).not.toContain(secreto);
    }
    for (const identificador of identificadores) {
      expect(eventos).not.toContain(identificador);
      expect(sesiones).not.toContain(identificador);
      expect(publico).not.toContain(identificador);
    }
    // Los errores no revelan datos internos.
    expect(publico).not.toMatch(/stack|node_modules|typeorm|SELECT |QueryFailed/i);
  });

  it('el rechazo por credenciales y por bloqueo es indistinguible hacia afuera (FR-003c)', async () => {
    await http()
      .post('/auth/registro')
      .send({ correo: 'ana@ejemplo.com', contrasena: CONTRASENA, nombreCompleto: 'Ana' })
      .expect(201);
    const intento = (correo: string) =>
      http().post('/auth/sesion').send({ correo, contrasena: INCORRECTA });

    const fallo = await intento('ana@ejemplo.com');
    for (let i = 0; i < 4; i++) await intento('ana@ejemplo.com');
    const bloqueado = await intento('ana@ejemplo.com');
    const desconocido = await intento('nadie@ejemplo.com');

    for (const r of [bloqueado, desconocido]) {
      expect(r.status).toBe(fallo.status);
      expect(r.body).toEqual(fallo.body);
    }
  });
});
