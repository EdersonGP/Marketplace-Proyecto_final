import request from 'supertest';
import { AplicacionDePrueba, REGISTRO_VALIDO, crearAplicacion } from '../soporte/aplicacion';

// RNF-12 · quickstart escenario 23
describe('Seguridad de transporte', () => {
  describe('fuera del entorno local', () => {
    let ctx: AplicacionDePrueba;

    beforeAll(async () => {
      ctx = await crearAplicacion({ entorno: 'produccion', confianzaProxy: true });
    });
    beforeEach(async () => {
      await ctx.limpiar();
      await request(ctx.app.getHttpServer())
        .post('/auth/registro')
        .set('X-Forwarded-Proto', 'https')
        .send(REGISTRO_VALIDO)
        .expect(201);
    });
    afterAll(() => ctx.cerrar());

    it('la cookie de sesión es HttpOnly, Secure y SameSite=Lax', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/auth/sesion')
        .set('X-Forwarded-Proto', 'https')
        .send({ correo: REGISTRO_VALIDO.correo, contrasena: REGISTRO_VALIDO.contrasena })
        .expect(200);

      const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) =>
        c.startsWith('sesion='),
      );
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/Secure/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
    });

    it('rechaza las solicitudes que no llegan por HTTPS, sin procesarlas', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/auth/registro')
        .send({ ...REGISTRO_VALIDO, correo: 'otra@ejemplo.com' })
        .expect(403);

      expect(res.body.mensaje).toMatch(/HTTPS/);
      const filas = await ctx.dataSource.query('SELECT 1 FROM usuarios WHERE correo = $1', [
        'otra@ejemplo.com',
      ]);
      expect(filas).toHaveLength(0);
    });

    it('envía cabeceras de seguridad', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/auth/sesion')
        .set('X-Forwarded-Proto', 'https')
        .send({ correo: 'x@ejemplo.com', contrasena: 'y' })
        .expect(401);

      expect(res.headers['strict-transport-security']).toBeDefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });
  });

  describe('fuera del entorno local y sin proxy de confianza', () => {
    let ctx: AplicacionDePrueba;

    beforeAll(async () => {
      ctx = await crearAplicacion({ entorno: 'produccion', confianzaProxy: false });
    });
    beforeEach(() => ctx.limpiar());
    afterAll(() => ctx.cerrar());

    it('una cabecera X-Forwarded-Proto falsificada no evade la exigencia de HTTPS', async () => {
      await request(ctx.app.getHttpServer())
        .post('/auth/registro')
        .set('X-Forwarded-Proto', 'https')
        .send(REGISTRO_VALIDO)
        .expect(403);

      const filas = await ctx.dataSource.query('SELECT 1 FROM usuarios');
      expect(filas).toHaveLength(0);
    });
  });

  describe('en el entorno local', () => {
    let ctx: AplicacionDePrueba;

    beforeAll(async () => {
      ctx = await crearAplicacion({ entorno: 'local' });
    });
    beforeEach(() => ctx.limpiar());
    afterAll(() => ctx.cerrar());

    it('acepta HTTP y la cookie sigue siendo HttpOnly y SameSite=Lax, sin Secure', async () => {
      const http = () => request(ctx.app.getHttpServer());
      await http().post('/auth/registro').send(REGISTRO_VALIDO).expect(201);

      const res = await http()
        .post('/auth/sesion')
        .send({ correo: REGISTRO_VALIDO.correo, contrasena: REGISTRO_VALIDO.contrasena })
        .expect(200);

      const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) =>
        c.startsWith('sesion='),
      );
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).not.toMatch(/Secure/i);
    });
  });
});
