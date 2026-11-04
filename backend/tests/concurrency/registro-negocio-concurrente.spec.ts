import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../integration/soporte/aplicacion';
import { NEGOCIO_VALIDO, crearVendedor } from '../integration/soporte/negocios';

// FR-004 · varias solicitudes simultáneas de registro del mismo usuario crean exactamente un negocio
describe('Registro concurrente de negocio por el mismo usuario', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  it.each([2, 8])('con %i solicitudes simultáneas se crea exactamente un negocio', async (n) => {
    const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');

    const respuestas = await Promise.all(
      Array.from({ length: n }, (_, i) =>
        request(ctx.app.getHttpServer())
          .post('/negocios')
          .set('Cookie', vendedor.cookie)
          .send({ ...NEGOCIO_VALIDO, nombre: `${NEGOCIO_VALIDO.nombre} ${i}` }),
      ),
    );

    const estados = respuestas.map((r) => r.status);
    expect(estados.filter((e) => e === 201)).toHaveLength(1);
    expect(estados.filter((e) => e === 409)).toHaveLength(n - 1);
    const filas = await ctx.dataSource.query('SELECT 1 FROM negocios WHERE responsable_id = $1', [
      vendedor.id,
    ]);
    expect(filas).toHaveLength(1);
  });
});
