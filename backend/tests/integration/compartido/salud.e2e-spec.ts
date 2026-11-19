import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';

// RNF-07 · QA-06 (funcionalidad 003): comprobación de disponibilidad básica
describe('GET /salud', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  afterAll(() => ctx.cerrar());

  it('responde 200 sin sesión cuando la API y la base de datos están disponibles', async () => {
    const res = await request(ctx.app.getHttpServer()).get('/salud').expect(200);

    expect(res.body).toEqual({ estado: 'ok', baseDatos: 'ok' });
  });

  it('no expone datos internos ni de usuarios', async () => {
    const res = await request(ctx.app.getHttpServer()).get('/salud').expect(200);

    expect(Object.keys(res.body).sort()).toEqual(['baseDatos', 'estado']);
  });
});
