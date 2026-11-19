import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../integration/soporte/productos';

// D-2 · FR-004, FR-010 · research.md §4 · quickstart escenario 31
describe('Publicar frente a quitar el precio (invariante: un producto publicado siempre tiene precio)', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  it('publicar y quitar el precio a la vez nunca deja un producto publicado sin precio', async () => {
    for (let ronda = 0; ronda < 25; ronda++) {
      await ctx.limpiar();
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

      const [publicar, quitar] = await Promise.all([
        http()
          .put(`/productos/${dueno.productoId}/publicacion`)
          .set('Cookie', dueno.cookie)
          .send({ publicado: true }),
        http()
          .patch(`/productos/${dueno.productoId}`)
          .set('Cookie', dueno.cookie)
          .send({ precio: null }),
      ]);

      // Cada solicitud termina con 200 o con 400 (conflicto con la regla), nunca con 500.
      expect([200, 400]).toContain(publicar.status);
      expect([200, 400]).toContain(quitar.status);
      const fila = await filaProducto(ctx, dueno.productoId);
      expect(fila.publicado === false || fila.precio !== null).toBe(true);
    }
  });

  it('publicaciones y despublicaciones simultáneas terminan sin error con un estado válido', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const respuestas = await Promise.all(
      [true, false, true, false, true].map((publicado) =>
        http()
          .put(`/productos/${dueno.productoId}/publicacion`)
          .set('Cookie', dueno.cookie)
          .send({ publicado }),
      ),
    );

    expect(respuestas.every((r) => r.status === 200)).toBe(true);
    const fila = await filaProducto(ctx, dueno.productoId);
    expect(typeof fila.publicado).toBe('boolean');
    expect(fila.precio).toBe('12.50');
  });
});
