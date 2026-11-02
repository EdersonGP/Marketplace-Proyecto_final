import request from 'supertest';
import {
  AplicacionDePrueba,
  REGISTRO_VALIDO,
  crearAplicacion,
} from '../integration/soporte/aplicacion';

// FR-002 · dos registros simultáneos con el mismo correo crean exactamente un usuario
describe('Registro concurrente con el mismo correo', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  it.each([2, 8])('con %i solicitudes simultáneas se crea exactamente un usuario', async (n) => {
    const respuestas = await Promise.all(
      Array.from({ length: n }, () =>
        request(ctx.app.getHttpServer()).post('/auth/registro').send(REGISTRO_VALIDO),
      ),
    );

    const estados = respuestas.map((r) => r.status).sort();
    expect(estados.filter((e) => e === 201)).toHaveLength(1);
    expect(estados.filter((e) => e === 409)).toHaveLength(n - 1);
    const filas = await ctx.dataSource.query('SELECT 1 FROM usuarios WHERE correo = $1', [
      REGISTRO_VALIDO.correo,
    ]);
    expect(filas).toHaveLength(1);
  });

  it('el correo se considera igual sin importar mayúsculas ni espacios', async () => {
    const variantes = ['ana@ejemplo.com', 'ANA@EJEMPLO.COM', ' Ana@Ejemplo.com '];

    const respuestas = await Promise.all(
      variantes.map((correo) =>
        request(ctx.app.getHttpServer())
          .post('/auth/registro')
          .send({ ...REGISTRO_VALIDO, correo }),
      ),
    );

    expect(respuestas.filter((r) => r.status === 201)).toHaveLength(1);
    const filas = await ctx.dataSource.query('SELECT 1 FROM usuarios');
    expect(filas).toHaveLength(1);
  });
});
