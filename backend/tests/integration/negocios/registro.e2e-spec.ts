import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { NEGOCIO_VALIDO, crearVendedor } from '../soporte/negocios';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-05 · RF-06 · FR-001 a FR-005, FR-014 · quickstart escenarios 1 a 4
describe('POST /negocios', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const negocios = () => ctx.dataSource.query('SELECT * FROM negocios');

  it('escenario 1: un Negocio/Vendedor registra su negocio → 201, ACTIVO, asociado y sin datos del responsable', async () => {
    const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');

    const res = await http()
      .post('/negocios')
      .set('Cookie', vendedor.cookie)
      .send(NEGOCIO_VALIDO)
      .expect(201);

    expect(res.body).toEqual({
      id: expect.any(String),
      nombre: NEGOCIO_VALIDO.nombre,
      descripcion: NEGOCIO_VALIDO.descripcion,
      categoria: NEGOCIO_VALIDO.categoria,
      horarioAtencion: NEGOCIO_VALIDO.horarioAtencion,
      contacto: NEGOCIO_VALIDO.contacto,
      ubicacion: null,
      estado: 'ACTIVO',
    });
    expect(JSON.stringify(res.body)).not.toContain(vendedor.id);
    const filas = await negocios();
    expect(filas).toHaveLength(1);
    expect(filas[0].responsable_id).toBe(vendedor.id);
  });

  it('solo el nombre es obligatorio', async () => {
    const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');

    const res = await http()
      .post('/negocios')
      .set('Cookie', vendedor.cookie)
      .send({ nombre: 'Mínimo' })
      .expect(201);

    expect(res.body).toMatchObject({
      nombre: 'Mínimo',
      descripcion: null,
      categoria: null,
      estado: 'ACTIVO',
    });
  });

  it.each([
    ['sin nombre', {}, 'nombre'],
    ['con nombre vacío', { nombre: '   ' }, 'nombre'],
    ['con nombre demasiado largo', { nombre: 'a'.repeat(121) }, 'nombre'],
    [
      'con descripción demasiado larga',
      { nombre: 'X', descripcion: 'a'.repeat(1001) },
      'descripcion',
    ],
    ['con categoría demasiado larga', { nombre: 'X', categoria: 'a'.repeat(81) }, 'categoria'],
  ])(
    'escenario 2: %s → 400 indicando qué corregir y no se crea el negocio',
    async (_n, cuerpo, campo) => {
      const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');

      const res = await http()
        .post('/negocios')
        .set('Cookie', vendedor.cookie)
        .send(cuerpo)
        .expect(400);

      expect(JSON.stringify(res.body)).toContain(campo);
      expect(await negocios()).toHaveLength(0);
    },
  );

  it.each([
    ['estado', { estado: 'DESACTIVADO' }],
    ['ubicacion', { ubicacion: 'Av. Principal 1' }],
    ['responsableId', { responsableId: '00000000-0000-4000-8000-000000000001' }],
    ['id', { id: '00000000-0000-4000-8000-000000000001' }],
  ])(
    'escenario 2: el campo no declarado %s → 400 y no se crea el negocio',
    async (_campo, extra) => {
      const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');

      await http()
        .post('/negocios')
        .set('Cookie', vendedor.cookie)
        .send({ ...NEGOCIO_VALIDO, ...extra })
        .expect(400);

      expect(await negocios()).toHaveLength(0);
    },
  );

  it('escenario 3: sin sesión → 401 indicando que se requiere iniciar sesión', async () => {
    const res = await http().post('/negocios').send(NEGOCIO_VALIDO).expect(401);

    expect(res.body.mensaje).toMatch(/sesión/i);
    expect(await negocios()).toHaveLength(0);
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'escenario 3: el rol %s → 403 indicando que no tiene permiso',
    async (rol) => {
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      const res = await http()
        .post('/negocios')
        .set('Cookie', usuario.cookie)
        .send(NEGOCIO_VALIDO)
        .expect(403);

      expect(res.body.mensaje).toMatch(/permiso/i);
      expect(await negocios()).toHaveLength(0);
    },
  );

  it('escenario 4: un segundo negocio del mismo usuario → 409 y el primero no cambia', async () => {
    const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');
    const primero = await http()
      .post('/negocios')
      .set('Cookie', vendedor.cookie)
      .send(NEGOCIO_VALIDO)
      .expect(201);

    await http()
      .post('/negocios')
      .set('Cookie', vendedor.cookie)
      .send({ nombre: 'Otro negocio' })
      .expect(409);

    const filas = await negocios();
    expect(filas).toHaveLength(1);
    expect(filas[0].id).toBe(primero.body.id);
    expect(filas[0].nombre).toBe(NEGOCIO_VALIDO.nombre);
  });

  it('dos vendedores pueden registrar negocios con el mismo nombre', async () => {
    const a = await crearVendedor(ctx, 'a@ejemplo.com');
    const b = await crearVendedor(ctx, 'b@ejemplo.com');

    await http().post('/negocios').set('Cookie', a.cookie).send(NEGOCIO_VALIDO).expect(201);
    await http().post('/negocios').set('Cookie', b.cookie).send(NEGOCIO_VALIDO).expect(201);

    expect(await negocios()).toHaveLength(2);
  });

  it('los rechazos quedan registrados como eventos de seguridad (FR-015)', async () => {
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    await http().post('/negocios').send(NEGOCIO_VALIDO).expect(401);
    await http().post('/negocios').set('Cookie', cliente.cookie).send(NEGOCIO_VALIDO).expect(403);

    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO' ORDER BY ocurrido_en, id`,
    );
    const motivos = eventos.map((e: { detalle: { motivo: string } }) => e.detalle.motivo).sort();
    expect(motivos).toEqual(['ROL', 'SIN_SESION']);
    expect(
      eventos.find((e: { detalle: { motivo: string } }) => e.detalle.motivo === 'ROL').usuario_id,
    ).toBe(cliente.id);
  });
});
