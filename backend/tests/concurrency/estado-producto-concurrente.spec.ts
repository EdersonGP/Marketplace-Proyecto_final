import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../integration/soporte/productos';

// FR-009 · research.md §3 · quickstart escenario 30
describe('Cambio de estado concurrente del mismo producto', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const estado = (cookie: string, id: string, valor: string) =>
    request(ctx.app.getHttpServer())
      .put(`/productos/${id}/estado`)
      .set('Cookie', cookie)
      .send({ estado: valor });

  it('solicitudes simultáneas ACTIVO y DESACTIVADO terminan sin error, con un estado válido y respuestas coherentes', async () => {
    for (let ronda = 0; ronda < 10; ronda++) {
      await ctx.limpiar();
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

      const respuestas = await Promise.all(
        ['DESACTIVADO', 'ACTIVO', 'DESACTIVADO', 'ACTIVO'].map((e) =>
          estado(dueno.cookie, dueno.productoId, e),
        ),
      );

      expect(respuestas.every((r) => r.status === 200)).toBe(true);
      const fila = await filaProducto(ctx, dueno.productoId);
      expect(['ACTIVO', 'DESACTIVADO']).toContain(fila.estado);
      for (const r of respuestas) expect(['ACTIVO', 'DESACTIVADO']).toContain(r.body.estado);
    }
  });

  it('repetir el mismo estado no cambia la fecha de actualización', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    await estado(dueno.cookie, dueno.productoId, 'DESACTIVADO').expect(200);
    const antes = await filaProducto(ctx, dueno.productoId);

    await Promise.all([
      estado(dueno.cookie, dueno.productoId, 'DESACTIVADO').expect(200),
      estado(dueno.cookie, dueno.productoId, 'DESACTIVADO').expect(200),
    ]);

    const despues = await filaProducto(ctx, dueno.productoId);
    expect(despues.estado).toBe('DESACTIVADO');
    expect(despues.actualizado_en).toEqual(antes.actualizado_en);
  });

  it('cambiar la actividad y la publicación a la vez conserva ambos cambios (son independientes)', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const [r1, r2] = await Promise.all([
      estado(dueno.cookie, dueno.productoId, 'DESACTIVADO'),
      request(ctx.app.getHttpServer())
        .put(`/productos/${dueno.productoId}/publicacion`)
        .set('Cookie', dueno.cookie)
        .send({ publicado: true }),
    ]);

    expect([r1.status, r2.status]).toEqual([200, 200]);
    expect(await filaProducto(ctx, dueno.productoId)).toMatchObject({
      estado: 'DESACTIVADO',
      publicado: true,
    });
  });
});
