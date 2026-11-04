import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedor, crearVendedorConNegocio, filaNegocio } from '../soporte/negocios';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// HU-06 · RF-07, RF-08 · FR-006, FR-007, FR-013, FR-014 · quickstart escenarios 10 a 16 y 23
describe('PATCH /negocios/{id} y PUT /negocios/{id}/ubicacion', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const actualizar = (cookie: string, id: string, cuerpo: unknown) =>
    http()
      .patch(`/negocios/${id}`)
      .set('Cookie', cookie)
      .send(cuerpo as object);
  const ubicar = (cookie: string, id: string, cuerpo: unknown) =>
    http()
      .put(`/negocios/${id}/ubicacion`)
      .set('Cookie', cookie)
      .send(cuerpo as object);
  const consultar = (cookie: string, id: string) =>
    http().get(`/negocios/${id}`).set('Cookie', cookie);
  const dosNegocios = async () => ({
    a: await crearVendedorConNegocio(ctx, 'a@ejemplo.com', { nombre: 'Negocio A' }),
    b: await crearVendedorConNegocio(ctx, 'b@ejemplo.com', { nombre: 'Negocio B' }),
  });

  describe('información', () => {
    it('escenario 10: el responsable actualiza su negocio → 200 y la consulta muestra los valores nuevos', async () => {
      const { a } = await dosNegocios();

      const res = await actualizar(a.cookie, a.negocioId, {
        nombre: 'Negocio A Renovado',
        horarioAtencion: 'Todos los días 8:00 a 18:00',
      }).expect(200);

      expect(res.body).toMatchObject({
        nombre: 'Negocio A Renovado',
        horarioAtencion: 'Todos los días 8:00 a 18:00',
      });
      const consulta = await consultar(a.cookie, a.negocioId).expect(200);
      expect(consulta.body).toMatchObject({
        nombre: 'Negocio A Renovado',
        horarioAtencion: 'Todos los días 8:00 a 18:00',
      });
    });

    it('escenario 11: actualización parcial, los demás campos no cambian', async () => {
      const { a } = await dosNegocios();

      await actualizar(a.cookie, a.negocioId, { contacto: '900 000 000' }).expect(200);

      const fila = await filaNegocio(ctx, a.negocioId);
      expect(fila).toMatchObject({
        nombre: 'Negocio A',
        descripcion: 'Pan artesanal todos los días',
        categoria: 'Alimentos',
        contacto: '900 000 000',
      });
    });

    it('escenario 11: un campo opcional enviado vacío o null queda sin dato', async () => {
      const { a } = await dosNegocios();

      const res = await actualizar(a.cookie, a.negocioId, {
        descripcion: '',
        categoria: null,
      }).expect(200);

      expect(res.body).toMatchObject({ descripcion: null, categoria: null, nombre: 'Negocio A' });
      const fila = await filaNegocio(ctx, a.negocioId);
      expect(fila.descripcion).toBeNull();
      expect(fila.categoria).toBeNull();
    });

    it('un cuerpo vacío no cambia nada → 200', async () => {
      const { a } = await dosNegocios();

      const res = await actualizar(a.cookie, a.negocioId, {}).expect(200);

      expect(res.body.nombre).toBe('Negocio A');
    });

    it.each([
      ['nombre vacío', { nombre: '   ' }, 'nombre'],
      ['nombre null', { nombre: null }, 'nombre'],
      ['nombre demasiado largo', { nombre: 'a'.repeat(121) }, 'nombre'],
      ['descripción demasiado larga', { descripcion: 'a'.repeat(1001) }, 'descripcion'],
    ])(
      'escenario 12: %s → 400 indicando qué corregir y el negocio no cambia',
      async (_n, cuerpo, campo) => {
        const { a } = await dosNegocios();

        const res = await actualizar(a.cookie, a.negocioId, {
          ...cuerpo,
          contacto: 'cambio válido',
        }).expect(400);

        expect(JSON.stringify(res.body)).toContain(campo);
        const fila = await filaNegocio(ctx, a.negocioId);
        expect(fila).toMatchObject({ nombre: 'Negocio A', contacto: '999 111 222' });
      },
    );

    it.each([
      ['ubicacion', { ubicacion: 'Av. 1' }],
      ['estado', { estado: 'DESACTIVADO' }],
      ['responsableId', { responsableId: '00000000-0000-4000-8000-000000000001' }],
      ['id', { id: '00000000-0000-4000-8000-000000000001' }],
    ])(
      'escenario 12: el campo no declarado %s → 400 y el negocio no cambia',
      async (_campo, extra) => {
        const { a } = await dosNegocios();

        await actualizar(a.cookie, a.negocioId, { nombre: 'Nuevo', ...extra }).expect(400);

        const fila = await filaNegocio(ctx, a.negocioId);
        expect(fila).toMatchObject({
          nombre: 'Negocio A',
          ubicacion: null,
          estado: 'ACTIVO',
          responsable_id: a.id,
        });
      },
    );

    it('escenario 19: un negocio desactivado se puede editar y su estado no cambia', async () => {
      const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
        estado: 'DESACTIVADO',
      });

      const res = await actualizar(dueno.cookie, dueno.negocioId, { nombre: 'Editado' }).expect(
        200,
      );

      expect(res.body).toMatchObject({ nombre: 'Editado', estado: 'DESACTIVADO' });
    });
  });

  describe('ubicación', () => {
    it('escenario 13: el responsable registra y luego modifica su ubicación → la consulta pública la muestra', async () => {
      const { a } = await dosNegocios();
      const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

      const primera = await ubicar(a.cookie, a.negocioId, {
        ubicacion: '  Jr. Lima 45, Ayacucho ',
      }).expect(200);
      expect(primera.body.ubicacion).toBe('Jr. Lima 45, Ayacucho');
      expect((await consultar(cliente.cookie, a.negocioId)).body.ubicacion).toBe(
        'Jr. Lima 45, Ayacucho',
      );

      await ubicar(a.cookie, a.negocioId, { ubicacion: 'Av. Nueva 9' }).expect(200);
      expect((await consultar(cliente.cookie, a.negocioId)).body.ubicacion).toBe('Av. Nueva 9');
    });

    it.each([null, '', '   '])('enviar la ubicación %p la elimina', async (valor) => {
      const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
        ubicacion: 'Av. Principal 1',
      });

      const res = await ubicar(dueno.cookie, dueno.negocioId, { ubicacion: valor }).expect(200);

      expect(res.body.ubicacion).toBeNull();
    });

    it('escenario 14: una ubicación de más de 300 caracteres → 400 y se conserva la anterior', async () => {
      const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
        ubicacion: 'Av. Principal 1',
      });

      const res = await ubicar(dueno.cookie, dueno.negocioId, {
        ubicacion: 'a'.repeat(301),
      }).expect(400);

      expect(JSON.stringify(res.body)).toContain('ubicacion');
      expect((await filaNegocio(ctx, dueno.negocioId)).ubicacion).toBe('Av. Principal 1');
    });

    it.each([{}, { ubicacion: 123 }, { ubicacion: 'Av. 1', estado: 'ACTIVO' }])(
      'un cuerpo mal formado (%j) → 400',
      async (cuerpo) => {
        const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');

        await ubicar(dueno.cookie, dueno.negocioId, cuerpo).expect(400);

        expect((await filaNegocio(ctx, dueno.negocioId)).ubicacion).toBeNull();
      },
    );
  });

  describe('aislamiento entre negocios y control de acceso', () => {
    it('escenario 15: el responsable de A no puede actualizar ni ubicar el negocio de B; B queda intacto', async () => {
      const { a, b } = await dosNegocios();
      const antes = await filaNegocio(ctx, b.negocioId);

      const res1 = await actualizar(a.cookie, b.negocioId, { nombre: 'Hackeado' }).expect(403);
      await ubicar(a.cookie, b.negocioId, { ubicacion: 'Av. Hackeada' }).expect(403);

      expect(res1.body.mensaje).toMatch(/permiso/i);
      expect(await filaNegocio(ctx, b.negocioId)).toEqual(antes);
      const eventos = await ctx.dataSource.query(
        `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO' ORDER BY ocurrido_en, id`,
      );
      expect(eventos).toHaveLength(2);
      expect(
        eventos.every(
          (e: { usuario_id: string; detalle: { motivo: string } }) =>
            e.usuario_id === a.id && e.detalle.motivo === 'PERTENENCIA',
        ),
      ).toBe(true);
      expect(eventos.map((e: { detalle: { operacion: string } }) => e.detalle.operacion)).toEqual([
        'ACTUALIZAR_NEGOCIO',
        'ACTUALIZAR_NEGOCIO',
      ]);
    });

    it('escenario 15: un Negocio/Vendedor sin negocio propio no puede modificar ninguno', async () => {
      const { a } = await dosNegocios();
      const sinNegocio = await crearVendedor(ctx, 'sin@ejemplo.com');

      await actualizar(sinNegocio.cookie, a.negocioId, { nombre: 'X' }).expect(403);
      await ubicar(sinNegocio.cookie, a.negocioId, { ubicacion: 'X' }).expect(403);

      expect((await filaNegocio(ctx, a.negocioId)).nombre).toBe('Negocio A');
    });

    it.each(['CLIENTE', 'REPARTIDOR', 'ADMINISTRADOR'])(
      'escenario 16: el rol %s → 403 con motivo ROL',
      async (rol) => {
        const { a } = await dosNegocios();
        const usuario = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

        await actualizar(usuario.cookie, a.negocioId, { nombre: 'X' }).expect(403);
        await ubicar(usuario.cookie, a.negocioId, { ubicacion: 'X' }).expect(403);

        expect((await filaNegocio(ctx, a.negocioId)).nombre).toBe('Negocio A');
        const eventos = await ctx.dataSource.query(
          `SELECT detalle FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO'`,
        );
        expect(
          eventos.every((e: { detalle: { motivo: string } }) => e.detalle.motivo === 'ROL'),
        ).toBe(true);
      },
    );

    it('sin sesión → 401 indicando que se requiere iniciar sesión', async () => {
      const { a } = await dosNegocios();

      const res = await http().patch(`/negocios/${a.negocioId}`).send({ nombre: 'X' }).expect(401);
      await http().put(`/negocios/${a.negocioId}/ubicacion`).send({ ubicacion: 'X' }).expect(401);

      expect(res.body.mensaje).toMatch(/sesión/i);
    });

    it('escenario 23: un negocio inexistente o un id inválido → 403, igual que un negocio ajeno', async () => {
      const { a, b } = await dosNegocios();

      const ajeno = await actualizar(a.cookie, b.negocioId, { nombre: 'X' }).expect(403);
      const inexistente = await actualizar(a.cookie, '00000000-0000-4000-8000-000000000000', {
        nombre: 'X',
      }).expect(403);
      const invalido = await actualizar(a.cookie, 'no-es-un-uuid', { nombre: 'X' }).expect(403);
      await ubicar(a.cookie, '00000000-0000-4000-8000-000000000000', { ubicacion: 'X' }).expect(
        403,
      );

      expect(inexistente.body).toEqual(ajeno.body);
      expect(invalido.body).toEqual(ajeno.body);
    });
  });
});
