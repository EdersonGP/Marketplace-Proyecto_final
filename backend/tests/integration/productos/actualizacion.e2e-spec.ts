import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-10 · RF-12, RF-14, RF-15 · FR-003 a FR-005, FR-008, FR-012, FR-014 · escenarios 8 a 16
describe('PATCH /productos/{id}', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const actualizar = (cookie: string, id: string, cuerpo: unknown) =>
    http()
      .patch(`/productos/${id}`)
      .set('Cookie', cookie)
      .send(cuerpo as object);
  const consultar = (cookie: string, id: string) =>
    http().get(`/productos/${id}`).set('Cookie', cookie);

  it('escenario 8: el responsable actualiza nombre, descripción, categoría y precio y la consulta lo muestra', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const res = await actualizar(dueno.cookie, dueno.productoId, {
      nombre: 'Pan de centeno',
      descripcion: 'Con semillas',
      categoria: 'HOGAR',
      precio: '8.5',
    }).expect(200);

    const esperado = {
      nombre: 'Pan de centeno',
      descripcion: 'Con semillas',
      categoria: 'HOGAR',
      precio: '8.50',
    };
    expect(res.body).toMatchObject(esperado);
    expect((await consultar(dueno.cookie, dueno.productoId)).body).toMatchObject(esperado);
  });

  it('escenario 9: una actualización parcial solo cambia los campos enviados', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const res = await actualizar(dueno.cookie, dueno.productoId, { precio: '20' }).expect(200);

    expect(res.body).toMatchObject({
      nombre: 'Pan integral',
      descripcion: 'Pan de masa madre',
      categoria: 'ALIMENTOS',
      precio: '20.00',
    });
  });

  it('escenario 9 y 11: un campo opcional vacío o null queda sin dato y los demás no cambian', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');

    const res = await actualizar(dueno.cookie, dueno.productoId, {
      descripcion: '',
      categoria: null,
      precio: null,
    }).expect(200);

    expect(res.body).toMatchObject({
      nombre: 'Pan integral',
      descripcion: null,
      categoria: null,
      precio: null,
      estado: 'ACTIVO',
      publicado: false,
    });
  });

  it('escenario 9: el nombre vacío o null → 400 y el producto no cambia', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    const antes = await filaProducto(ctx, dueno.productoId);

    await actualizar(dueno.cookie, dueno.productoId, { nombre: '   ' }).expect(400);
    await actualizar(dueno.cookie, dueno.productoId, { nombre: null }).expect(400);

    expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
  });

  it.each([
    ['precio cero', { precio: '0' }],
    ['precio negativo', { precio: '-5' }],
    ['precio con más de 2 decimales', { precio: '1.999' }],
    ['precio no numérico', { precio: 'gratis' }],
    ['precio sobre el máximo', { precio: '1000000' }],
    ['precio como número JSON', { precio: 10 }],
    ['categoría fuera de la lista', { categoria: 'TECNOLOGIA' }],
    ['nombre demasiado largo', { nombre: 'a'.repeat(121) }],
    ['descripción demasiado larga', { descripcion: 'a'.repeat(1001) }],
    ['campo no declarado estado', { estado: 'DESACTIVADO' }],
    ['campo no declarado publicado', { publicado: true }],
    ['campo no declarado negocioId', { negocioId: '00000000-0000-4000-8000-000000000000' }],
    ['válido junto con inválido', { nombre: 'Nuevo', precio: '0' }],
  ])('escenario 10: %s → 400 y el producto no cambia', async (_caso, cuerpo) => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    const antes = await filaProducto(ctx, dueno.productoId);

    await actualizar(dueno.cookie, dueno.productoId, cuerpo).expect(400);

    expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
  });

  it('escenario 12: un producto desactivado y uno publicado se editan sin cambiar sus estados', async () => {
    const desactivado = await crearVendedorConProducto(ctx, 'a@ejemplo.com', {
      estado: 'DESACTIVADO',
    });
    const publicado = await crearVendedorConProducto(ctx, 'b@ejemplo.com', { publicado: true });

    const a = await actualizar(desactivado.cookie, desactivado.productoId, {
      nombre: 'Editado A',
    }).expect(200);
    const b = await actualizar(publicado.cookie, publicado.productoId, {
      nombre: 'Editado B',
      precio: '30',
    }).expect(200);

    expect(a.body).toMatchObject({ nombre: 'Editado A', estado: 'DESACTIVADO', publicado: false });
    expect(b.body).toMatchObject({
      nombre: 'Editado B',
      precio: '30.00',
      estado: 'ACTIVO',
      publicado: true,
    });
  });

  it('escenario 13: quitar el precio a un producto publicado → 400 y sigue con precio y publicado', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', { publicado: true });

    const res = await actualizar(dueno.cookie, dueno.productoId, { precio: null }).expect(400);

    expect(res.body.errores).toHaveProperty('precio');
    expect(await filaProducto(ctx, dueno.productoId)).toMatchObject({
      precio: '12.50',
      publicado: true,
    });
  });

  it('escenario 14: el responsable de A no actualiza el producto de B → 403, B intacto y evento PERTENENCIA', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');
    const antes = await filaProducto(ctx, b.productoId);

    await actualizar(a.cookie, b.productoId, { nombre: 'Robado', precio: '1' }).expect(403);

    expect(await filaProducto(ctx, b.productoId)).toEqual(antes);
    const eventos = await ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuario_id).toBe(a.id);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'ACTUALIZAR_PRODUCTO',
      motivo: 'PERTENENCIA',
    });
  });

  it('escenario 15: inexistente o con identificador inválido → 403, igual que uno ajeno', async () => {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');

    const ajeno = await actualizar(a.cookie, b.productoId, { nombre: 'X' }).expect(403);
    const inexistente = await actualizar(a.cookie, '00000000-0000-4000-8000-000000000000', {
      nombre: 'X',
    }).expect(403);
    const invalido = await actualizar(a.cookie, 'no-es-un-uuid', { nombre: 'X' }).expect(403);

    expect(inexistente.body).toEqual(ajeno.body);
    expect(invalido.body).toEqual(ajeno.body);
  });

  it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
    'escenario 16: el rol %s → 403 y el producto no cambia',
    async (rol) => {
      const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
      const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);
      const antes = await filaProducto(ctx, dueno.productoId);

      await actualizar(usuario.cookie, dueno.productoId, { nombre: 'X' }).expect(403);

      expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
    },
  );

  it('escenario 16: sin sesión → 401 y el producto no cambia', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    const antes = await filaProducto(ctx, dueno.productoId);

    await http().patch(`/productos/${dueno.productoId}`).send({ nombre: 'X' }).expect(401);

    expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
  });
});
