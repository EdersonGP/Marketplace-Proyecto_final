import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';

// FR-015 · RF-96 · el primer Administrador se crea por un mecanismo controlado, no por el registro público
describe('Script crear-primer-administrador', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const ADMIN = { ADMIN_CORREO: 'Admin@Ejemplo.com', ADMIN_CONTRASENA: 'clave-del-admin-123' };

  function ejecutarScript(env: Record<string, string> = ADMIN) {
    const raiz = join(__dirname, '..', '..', '..');
    return spawnSync(
      process.execPath,
      ['-r', 'ts-node/register', join(raiz, 'scripts', 'crear-primer-administrador.ts')],
      {
        cwd: raiz,
        env: {
          ...process.env,
          BD_NOMBRE: process.env.BD_NOMBRE,
          ADMIN_CORREO: '',
          ADMIN_CONTRASENA: '',
          ...env,
        },
        encoding: 'utf8',
        timeout: 60_000,
      },
    );
  }

  it('crea un Administrador, una segunda ejecución se rechaza y la contraseña no se imprime', async () => {
    const primera = ejecutarScript();
    expect(primera.status).toBe(0);

    const filas = await ctx.dataSource.query('SELECT correo, rol, credencial FROM usuarios');
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ correo: 'admin@ejemplo.com', rol: 'ADMINISTRADOR' });
    expect(filas[0].credencial).toMatch(/^\$argon2id\$/);

    const segunda = ejecutarScript({ ...ADMIN, ADMIN_CORREO: 'otro@ejemplo.com' });
    expect(segunda.status).toBe(1);
    expect(await ctx.dataSource.query('SELECT 1 FROM usuarios')).toHaveLength(1);

    expect(primera.stdout + primera.stderr + segunda.stdout + segunda.stderr).not.toContain(
      ADMIN.ADMIN_CONTRASENA,
    );
  });

  it('el Administrador creado puede iniciar sesión', async () => {
    expect(ejecutarScript().status).toBe(0);

    const res = await request(ctx.app.getHttpServer())
      .post('/auth/sesion')
      .send({ correo: 'admin@ejemplo.com', contrasena: ADMIN.ADMIN_CONTRASENA })
      .expect(200);

    expect(res.body.rol).toBe('ADMINISTRADOR');
  });

  it('sin correo o contraseña configurados falla sin crear nada', async () => {
    const resultado = ejecutarScript({ ADMIN_CORREO: '', ADMIN_CONTRASENA: '' });

    expect(resultado.status).not.toBe(0);
    expect(await ctx.dataSource.query('SELECT 1 FROM usuarios')).toHaveLength(0);
  });

  it('una contraseña inválida se rechaza sin crear nada', async () => {
    const resultado = ejecutarScript({ ...ADMIN, ADMIN_CONTRASENA: 'corta' });

    expect(resultado.status).not.toBe(0);
    expect(await ctx.dataSource.query('SELECT 1 FROM usuarios')).toHaveLength(0);
  });

  it('el registro público nunca produce un Administrador', async () => {
    await request(ctx.app.getHttpServer())
      .post('/auth/registro')
      .send({ correo: 'x@ejemplo.com', contrasena: 'contrasena-valida', nombreCompleto: 'X' })
      .expect(201);

    const filas = await ctx.dataSource.query(`SELECT 1 FROM usuarios WHERE rol = 'ADMINISTRADOR'`);
    expect(filas).toHaveLength(0);
  });
});
