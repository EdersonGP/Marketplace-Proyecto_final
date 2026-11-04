import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { NEGOCIO_VALIDO, crearVendedor, crearVendedorConNegocio } from '../soporte/negocios';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// FR-015, FR-011 · quickstart escenario 21 · seguridad (T043)
describe('Eventos de seguridad de Negocios', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  async function recorrerRechazos() {
    const a = await crearVendedorConNegocio(ctx, 'a@ejemplo.com', { nombre: 'Negocio A' });
    const b = await crearVendedorConNegocio(ctx, 'b@ejemplo.com', { nombre: 'Negocio B' });
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');
    const respuestas: request.Response[] = [];
    const guardar = async (peticion: request.Test) => {
      const res = await peticion;
      respuestas.push(res);
      return res;
    };

    // Sin sesión
    await guardar(http().post('/negocios').send(NEGOCIO_VALIDO));
    await guardar(http().patch(`/negocios/${a.negocioId}`).send({ nombre: 'X' }));
    await guardar(http().put(`/negocios/${a.negocioId}/ubicacion`).send({ ubicacion: 'X' }));
    await guardar(http().put(`/negocios/${a.negocioId}/estado`).send({ estado: 'DESACTIVADO' }));
    await guardar(http().get(`/negocios/${a.negocioId}`));
    // Rol (primera barrera, guardia de roles)
    await guardar(http().post('/negocios').set('Cookie', cliente.cookie).send(NEGOCIO_VALIDO));
    await guardar(
      http().patch(`/negocios/${a.negocioId}`).set('Cookie', cliente.cookie).send({ nombre: 'X' }),
    );
    await guardar(
      http()
        .put(`/negocios/${a.negocioId}/ubicacion`)
        .set('Cookie', cliente.cookie)
        .send({ ubicacion: 'X' }),
    );
    await guardar(
      http()
        .put(`/negocios/${a.negocioId}/estado`)
        .set('Cookie', cliente.cookie)
        .send({ estado: 'DESACTIVADO' }),
    );
    // Pertenencia (caso de uso)
    await guardar(
      http().patch(`/negocios/${b.negocioId}`).set('Cookie', a.cookie).send({ nombre: 'X' }),
    );
    await guardar(
      http()
        .put(`/negocios/${b.negocioId}/ubicacion`)
        .set('Cookie', a.cookie)
        .send({ ubicacion: 'X' }),
    );
    await guardar(
      http()
        .put(`/negocios/${b.negocioId}/estado`)
        .set('Cookie', a.cookie)
        .send({ estado: 'DESACTIVADO' }),
    );
    return { a, b, cliente, respuestas };
  }

  type Evento = {
    tipo: string;
    usuario_id: string | null;
    ocurrido_en: Date;
    detalle: { operacion: string; motivo: string };
  };
  const rechazos = (): Promise<Evento[]> =>
    ctx.dataSource.query(
      `SELECT * FROM eventos_seguridad WHERE tipo = 'ACCESO_RECHAZADO' ORDER BY ocurrido_en, id`,
    );

  it('escenario 21: cada rechazo genera un evento con usuario (si existe), operación, motivo y fecha y hora', async () => {
    const { a, cliente } = await recorrerRechazos();

    const eventos = await rechazos();

    expect(eventos).toHaveLength(12);
    expect(
      eventos.every((e) => e.ocurrido_en instanceof Date && !isNaN(e.ocurrido_en.getTime())),
    ).toBe(true);
    const porMotivo = (motivo: string) => eventos.filter((e) => e.detalle.motivo === motivo);
    expect(porMotivo('SIN_SESION')).toHaveLength(5);
    expect(porMotivo('SIN_SESION').every((e) => e.usuario_id === null)).toBe(true);
    expect(porMotivo('ROL')).toHaveLength(4);
    expect(porMotivo('ROL').every((e) => e.usuario_id === cliente.id)).toBe(true);
    expect(porMotivo('PERTENENCIA')).toHaveLength(3);
    expect(porMotivo('PERTENENCIA').every((e) => e.usuario_id === a.id)).toBe(true);
    expect(
      eventos.every(
        (e) => typeof e.detalle.operacion === 'string' && e.detalle.operacion.length > 0,
      ),
    ).toBe(true);
    // El reloj simulado da la misma hora a todos los eventos, así que no se asume un orden.
    expect(
      porMotivo('PERTENENCIA')
        .map((e) => e.detalle.operacion)
        .sort(),
    ).toEqual(['ACTUALIZAR_NEGOCIO', 'ACTUALIZAR_NEGOCIO', 'CAMBIAR_ESTADO_NEGOCIO']);
  });

  it('el rechazo de un vendedor sin negocio queda registrado con su usuario', async () => {
    const a = await crearVendedorConNegocio(ctx, 'a@ejemplo.com');
    const sin = await crearVendedor(ctx, 'sin@ejemplo.com');

    await http()
      .patch(`/negocios/${a.negocioId}`)
      .set('Cookie', sin.cookie)
      .send({ nombre: 'X' })
      .expect(403);

    const eventos = await rechazos();
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({ usuario_id: sin.id });
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'ACTUALIZAR_NEGOCIO',
      motivo: 'PERTENENCIA',
    });
  });

  it('las operaciones permitidas no generan eventos de rechazo', async () => {
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

    await http()
      .patch(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'Nuevo' })
      .expect(200);
    await http()
      .put(`/negocios/${dueno.negocioId}/estado`)
      .set('Cookie', dueno.cookie)
      .send({ estado: 'DESACTIVADO' })
      .expect(200);
    await http().get(`/negocios/${dueno.negocioId}`).set('Cookie', cliente.cookie).expect(200);

    expect(await rechazos()).toHaveLength(0);
  });

  it('FR-011: ni las respuestas ni los eventos exponen datos del responsable más allá del usuario del evento', async () => {
    const { a, b, respuestas } = await recorrerRechazos();
    const consulta = await http()
      .get(`/negocios/${b.negocioId}`)
      .set('Cookie', a.cookie)
      .expect(200);
    const publico = [...respuestas, consulta]
      .map((r) => JSON.stringify(r.body) + JSON.stringify(r.headers))
      .join('\n');
    const detalles = JSON.stringify((await rechazos()).map((e) => e.detalle));

    for (const secreto of [
      b.id,
      'b@ejemplo.com',
      'a@ejemplo.com',
      'contrasena-valida',
      '$argon2',
    ]) {
      expect(publico).not.toContain(secreto);
      expect(detalles).not.toContain(secreto);
    }
    expect(publico).not.toMatch(
      /stack|node_modules|typeorm|SELECT |QueryFailed|responsable_id|responsableId/i,
    );
  });
});
