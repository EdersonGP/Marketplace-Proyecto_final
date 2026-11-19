import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../integration/soporte/productos';

// Caso límite de la spec 003 · research.md §7 · quickstart escenario 29
describe('Actualización concurrente del mismo producto', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const patch = (cookie: string, id: string, cuerpo: object) =>
    request(ctx.app.getHttpServer()).patch(`/productos/${id}`).set('Cookie', cookie).send(cuerpo);

  it('dos PATCH simultáneos sobre campos distintos conservan ambos cambios', async () => {
    for (let ronda = 0; ronda < 10; ronda++) {
      await ctx.limpiar();
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

      const [r1, r2] = await Promise.all([
        patch(dueno.cookie, dueno.productoId, { descripcion: `descripción ${ronda}` }),
        patch(dueno.cookie, dueno.productoId, { precio: `${ronda + 1}.25` }),
      ]);

      expect([r1.status, r2.status]).toEqual([200, 200]);
      const fila = await filaProducto(ctx, dueno.productoId);
      expect(fila.descripcion).toBe(`descripción ${ronda}`);
      expect(fila.precio).toBe(`${ronda + 1}.25`);
      expect(fila.nombre).toBe('Pan integral');
    }
  });

  it('dos PATCH simultáneos sobre el mismo campo terminan sin error y queda uno de los valores', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const respuestas = await Promise.all(
      ['Nombre uno', 'Nombre dos', 'Nombre tres'].map((nombre) =>
        patch(dueno.cookie, dueno.productoId, { nombre }),
      ),
    );

    expect(respuestas.every((r) => r.status === 200)).toBe(true);
    const fila = await filaProducto(ctx, dueno.productoId);
    expect(['Nombre uno', 'Nombre dos', 'Nombre tres']).toContain(fila.nombre);
    expect(fila.descripcion).toBe('Pan de masa madre');
    expect(fila.estado).toBe('ACTIVO');
    expect(fila.publicado).toBe(false);
  });

  it('una edición de información y un cambio de actividad simultáneos conservan ambos', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const [r1, r2] = await Promise.all([
      patch(dueno.cookie, dueno.productoId, { nombre: 'Nombre nuevo' }),
      request(ctx.app.getHttpServer())
        .put(`/productos/${dueno.productoId}/estado`)
        .set('Cookie', dueno.cookie)
        .send({ estado: 'DESACTIVADO' }),
    ]);

    expect([r1.status, r2.status]).toEqual([200, 200]);
    const fila = await filaProducto(ctx, dueno.productoId);
    expect(fila).toMatchObject({ nombre: 'Nombre nuevo', estado: 'DESACTIVADO' });
  });
});
