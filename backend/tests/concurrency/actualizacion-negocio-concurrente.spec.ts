import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { crearVendedorConNegocio, filaNegocio } from '../integration/soporte/negocios';

// Caso límite de la spec · research.md §7 · quickstart escenario 22
describe('Actualización concurrente del mismo negocio', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const patch = (cookie: string, id: string, cuerpo: object) =>
    request(ctx.app.getHttpServer()).patch(`/negocios/${id}`).set('Cookie', cookie).send(cuerpo);

  it('dos PATCH simultáneos sobre campos distintos conservan ambos cambios', async () => {
    for (let ronda = 0; ronda < 10; ronda++) {
      await ctx.limpiar();
      const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

      const [r1, r2] = await Promise.all([
        patch(dueno.cookie, dueno.negocioId, { descripcion: `descripción ${ronda}` }),
        patch(dueno.cookie, dueno.negocioId, { categoria: `categoría ${ronda}` }),
      ]);

      expect([r1.status, r2.status]).toEqual([200, 200]);
      const fila = await filaNegocio(ctx, dueno.negocioId);
      expect(fila.descripcion).toBe(`descripción ${ronda}`);
      expect(fila.categoria).toBe(`categoría ${ronda}`);
      expect(fila.nombre).toBe('Panadería Don Pepe');
    }
  });

  it('dos PATCH simultáneos sobre el mismo campo terminan sin error y queda uno de los dos valores', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

    const respuestas = await Promise.all(
      ['Nombre uno', 'Nombre dos', 'Nombre tres'].map((nombre) =>
        patch(dueno.cookie, dueno.negocioId, { nombre }),
      ),
    );

    expect(respuestas.every((r) => r.status === 200)).toBe(true);
    const fila = await filaNegocio(ctx, dueno.negocioId);
    expect(['Nombre uno', 'Nombre dos', 'Nombre tres']).toContain(fila.nombre);
    expect(fila.descripcion).toBe('Pan artesanal todos los días');
    expect(fila.estado).toBe('ACTIVO');
  });

  it('una edición de información y una de ubicación simultáneas conservan ambas', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

    const [r1, r2] = await Promise.all([
      patch(dueno.cookie, dueno.negocioId, { nombre: 'Nombre nuevo' }),
      request(ctx.app.getHttpServer())
        .put(`/negocios/${dueno.negocioId}/ubicacion`)
        .set('Cookie', dueno.cookie)
        .send({ ubicacion: 'Av. Nueva 9' }),
    ]);

    expect([r1.status, r2.status]).toEqual([200, 200]);
    const fila = await filaNegocio(ctx, dueno.negocioId);
    expect(fila).toMatchObject({ nombre: 'Nombre nuevo', ubicacion: 'Av. Nueva 9' });
  });
});
