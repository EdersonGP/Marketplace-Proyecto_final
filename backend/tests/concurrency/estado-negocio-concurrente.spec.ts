import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { crearVendedorConNegocio, filaNegocio } from '../integration/soporte/negocios';

// FR-008 · quickstart escenario 18
describe('Cambio de estado concurrente del mismo negocio', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const estado = (cookie: string, id: string, valor: string) =>
    request(ctx.app.getHttpServer())
      .put(`/negocios/${id}/estado`)
      .set('Cookie', cookie)
      .send({ estado: valor });

  it('solicitudes simultáneas ACTIVO y DESACTIVADO terminan sin error, con un estado válido y respuestas coherentes', async () => {
    for (let ronda = 0; ronda < 10; ronda++) {
      await ctx.limpiar();
      const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

      const respuestas = await Promise.all(
        ['DESACTIVADO', 'ACTIVO', 'DESACTIVADO', 'ACTIVO'].map((e) =>
          estado(dueno.cookie, dueno.negocioId, e),
        ),
      );

      expect(respuestas.every((r) => r.status === 200)).toBe(true);
      const fila = await filaNegocio(ctx, dueno.negocioId);
      expect(['ACTIVO', 'DESACTIVADO']).toContain(fila.estado);
      for (const r of respuestas) expect(['ACTIVO', 'DESACTIVADO']).toContain(r.body.estado);
    }
  });

  it('repetir el mismo estado no cambia la fecha de actualización', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    await estado(dueno.cookie, dueno.negocioId, 'DESACTIVADO').expect(200);
    const antes = await filaNegocio(ctx, dueno.negocioId);

    await Promise.all([
      estado(dueno.cookie, dueno.negocioId, 'DESACTIVADO').expect(200),
      estado(dueno.cookie, dueno.negocioId, 'DESACTIVADO').expect(200),
    ]);

    const despues = await filaNegocio(ctx, dueno.negocioId);
    expect(despues.estado).toBe('DESACTIVADO');
    expect(despues.actualizado_en).toEqual(antes.actualizado_en);
  });
});
