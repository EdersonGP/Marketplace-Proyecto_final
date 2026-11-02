import request from 'supertest';
import { AplicacionDePrueba, REGISTRO_VALIDO, crearAplicacion } from '../soporte/aplicacion';

// HU-01 · RF-01 · FR-001, FR-002, FR-014 · quickstart escenarios 1 a 4
describe('POST /auth/registro', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const usuarios = () => ctx.dataSource.query('SELECT * FROM usuarios');

  it('escenario 1: datos válidos → 201 con rol CLIENTE y sin credenciales', async () => {
    const res = await http().post('/auth/registro').send(REGISTRO_VALIDO).expect(201);

    expect(res.body).toEqual({
      id: expect.any(String),
      correo: 'ana@ejemplo.com',
      nombreCompleto: 'Ana Pérez',
      rol: 'CLIENTE',
    });
    const filas = await usuarios();
    expect(filas).toHaveLength(1);
    expect(filas[0].rol).toBe('CLIENTE');
    expect(filas[0].credencial).not.toContain(REGISTRO_VALIDO.contrasena);
    expect(filas[0].credencial).toMatch(/^\$argon2id\$/);
  });

  it('escenario 2: correo repetido (aunque cambien mayúsculas) → 409 y un solo usuario', async () => {
    await http().post('/auth/registro').send(REGISTRO_VALIDO).expect(201);

    const res = await http()
      .post('/auth/registro')
      .send({ ...REGISTRO_VALIDO, correo: 'ANA@Ejemplo.com' })
      .expect(409);

    expect(res.body.mensaje).toBeDefined();
    expect(await usuarios()).toHaveLength(1);
  });

  it.each([
    ['correo con formato inválido', { correo: 'no-es-correo' }, 'correo'],
    ['contraseña demasiado corta', { contrasena: '1234567' }, 'contrasena'],
    ['contraseña demasiado larga', { contrasena: 'a'.repeat(129) }, 'contrasena'],
    ['nombre vacío', { nombreCompleto: '   ' }, 'nombreCompleto'],
    ['teléfono inválido', { telefono: 'abc' }, 'telefono'],
  ])('escenario 3: %s → 400 indicando qué corregir', async (_nombre, cambio, campo) => {
    const res = await http()
      .post('/auth/registro')
      .send({ ...REGISTRO_VALIDO, ...cambio })
      .expect(400);

    expect(res.body.errores).toHaveProperty(campo);
    expect(await usuarios()).toHaveLength(0);
  });

  it('escenario 3: datos obligatorios ausentes → 400', async () => {
    await http().post('/auth/registro').send({ correo: 'ana@ejemplo.com' }).expect(400);
    expect(await usuarios()).toHaveLength(0);
  });

  it.each(['ADMINISTRADOR', 'CLIENTE', 'cualquier-cosa'])(
    'escenario 4: cuerpo con campo de rol (%s) → 400 y no se crea el usuario',
    async (rol) => {
      await http()
        .post('/auth/registro')
        .send({ ...REGISTRO_VALIDO, rol })
        .expect(400);

      expect(await usuarios()).toHaveLength(0);
    },
  );

  it('no revela datos internos en los errores', async () => {
    const res = await http().post('/auth/registro').send('no es json').type('json').expect(400);

    expect(JSON.stringify(res.body)).not.toMatch(/stack|node_modules|SELECT|typeorm/i);
  });
});
