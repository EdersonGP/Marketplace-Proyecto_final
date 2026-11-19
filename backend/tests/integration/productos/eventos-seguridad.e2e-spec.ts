import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedor } from '../soporte/negocios';
import { PRODUCTO_VALIDO, crearVendedorConProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// FR-016, FR-018 · quickstart escenarios 27 y 28 · seguridad (T048)
describe('Eventos de seguridad de Productos', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  async function recorrerRechazos() {
    const a = await crearVendedorConProducto(ctx, 'a@ejemplo.com');
    const b = await crearVendedorConProducto(ctx, 'b@ejemplo.com');
    const sinNegocio = await crearVendedor(ctx, 'sin-negocio@ejemplo.com');
    const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');
    const respuestas: request.Response[] = [];
    const guardar = async (peticion: request.Test) => {
      const res = await peticion;
      respuestas.push(res);
      return res;
    };
    const p = a.productoId;
    const ajeno = b.productoId;

    // Sin sesión
    await guardar(http().post('/productos').send(PRODUCTO_VALIDO));
    await guardar(http().get(`/productos/${p}`));
    await guardar(http().patch(`/productos/${p}`).send({ nombre: 'X' }));
    await guardar(http().put(`/productos/${p}/estado`).send({ estado: 'DESACTIVADO' }));
    await guardar(http().put(`/productos/${p}/publicacion`).send({ publicado: true }));
    // Rol (primera barrera, guardia de roles)
    await guardar(http().post('/productos').set('Cookie', cliente.cookie).send(PRODUCTO_VALIDO));
    await guardar(http().get(`/productos/${p}`).set('Cookie', cliente.cookie));
    await guardar(
      http().patch(`/productos/${p}`).set('Cookie', cliente.cookie).send({ nombre: 'X' }),
    );
    await guardar(
      http()
        .put(`/productos/${p}/estado`)
        .set('Cookie', cliente.cookie)
        .send({ estado: 'DESACTIVADO' }),
    );
    await guardar(
      http()
        .put(`/productos/${p}/publicacion`)
        .set('Cookie', cliente.cookie)
        .send({ publicado: true }),
    );
    // Pertenencia (caso de uso)
    await guardar(http().post('/productos').set('Cookie', sinNegocio.cookie).send(PRODUCTO_VALIDO));
    await guardar(http().get(`/productos/${ajeno}`).set('Cookie', a.cookie));
    await guardar(
      http().patch(`/productos/${ajeno}`).set('Cookie', a.cookie).send({ nombre: 'X' }),
    );
    await guardar(
      http()
        .put(`/productos/${ajeno}/estado`)
        .set('Cookie', a.cookie)
        .send({ estado: 'DESACTIVADO' }),
    );
    await guardar(
      http()
        .put(`/productos/${ajeno}/publicacion`)
        .set('Cookie', a.cookie)
        .send({ publicado: true }),
    );
    return { a, b, sinNegocio, cliente, respuestas };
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

  it('escenario 27: cada rechazo por sesión, rol o pertenencia deja un evento con usuario, operación, motivo y fecha', async () => {
    const { a, sinNegocio, cliente } = await recorrerRechazos();

    const eventos = await rechazos();

    expect(eventos).toHaveLength(15);
    const porMotivo = (motivo: string) => eventos.filter((e) => e.detalle.motivo === motivo);
    expect(porMotivo('SIN_SESION')).toHaveLength(5);
    expect(porMotivo('ROL')).toHaveLength(5);
    expect(porMotivo('PERTENENCIA')).toHaveLength(5);
    for (const evento of porMotivo('SIN_SESION')) expect(evento.usuario_id).toBeNull();
    expect(porMotivo('ROL').every((e) => e.usuario_id === cliente.id)).toBe(true);
    const pertenencia = porMotivo('PERTENENCIA');
    expect(pertenencia.filter((e) => e.usuario_id === a.id)).toHaveLength(4);
    expect(pertenencia.filter((e) => e.usuario_id === sinNegocio.id)).toHaveLength(1);
    expect(pertenencia.map((e) => e.detalle.operacion).sort()).toEqual([
      'ACTUALIZAR_PRODUCTO',
      'CAMBIAR_ESTADO_PRODUCTO',
      'CAMBIAR_PUBLICACION_PRODUCTO',
      'CONSULTAR_PRODUCTO',
      'REGISTRAR_PRODUCTO',
    ]);
    for (const evento of eventos) {
      expect(evento.ocurrido_en).toBeInstanceOf(Date);
      expect(Object.keys(evento.detalle).sort()).toEqual(['motivo', 'operacion']);
    }
  });

  it('escenario 27: los rechazos son 401 sin sesión y 403 en los demás casos', async () => {
    const { respuestas } = await recorrerRechazos();

    expect(respuestas.map((r) => r.status)).toEqual([
      401, 401, 401, 401, 401, 403, 403, 403, 403, 403, 403, 403, 403, 403, 403,
    ]);
  });

  it('escenario 28: ni las respuestas de rechazo ni los eventos contienen datos del responsable', async () => {
    const { a, b, respuestas } = await recorrerRechazos();

    const texto = JSON.stringify(respuestas.map((r) => r.body));
    expect(texto).not.toContain(a.correo);
    expect(texto).not.toContain(b.correo);
    expect(texto).not.toContain(b.id);
    expect(texto).not.toContain(b.negocioId);
    const eventos = JSON.stringify(await rechazos());
    expect(eventos).not.toContain('@ejemplo.com');
  });
});
