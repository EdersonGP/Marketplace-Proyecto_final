import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { crearUsuarioConSesion } from '../integration/soporte/usuarios';

// FR-014b · dos Administradores se quitan el rol mutuamente a la vez: siempre queda al menos uno
describe('Cambio de rol concurrente', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  afterAll(() => ctx.cerrar());

  it('nunca deja al sistema sin Administradores', async () => {
    for (let ronda = 0; ronda < 10; ronda++) {
      await ctx.limpiar();
      const a = await crearUsuarioConSesion(ctx, 'a@ejemplo.com', 'ADMINISTRADOR');
      const b = await crearUsuarioConSesion(ctx, 'b@ejemplo.com', 'ADMINISTRADOR');
      const quitarRol = (actor: { cookie: string }, objetivo: { id: string }) =>
        request(ctx.app.getHttpServer())
          .put(`/usuarios/${objetivo.id}/rol`)
          .set('Cookie', actor.cookie)
          .send({ rol: 'CLIENTE' });

      const [ab, ba] = await Promise.all([quitarRol(a, b), quitarRol(b, a)]);

      const estados = [ab.status, ba.status].sort();
      expect(estados).toEqual([200, 403]);
      const administradores = await ctx.dataSource.query(
        `SELECT 1 FROM usuarios WHERE rol = 'ADMINISTRADOR'`,
      );
      expect(administradores).toHaveLength(1);
    }
  });
});
