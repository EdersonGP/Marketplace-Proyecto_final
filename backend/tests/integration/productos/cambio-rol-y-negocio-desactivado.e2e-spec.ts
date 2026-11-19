import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConProducto, filaProducto } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// FR-017 · A-6 · RF-04, RF-09 · quickstart escenarios 25 y 26
describe('Productos: cambio de rol del responsable y negocio desactivado', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  it('escenario 25: un responsable cuyo negocio está desactivado sigue gestionando sus productos', async () => {
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    await http()
      .put(`/negocios/${dueno.negocioId}/estado`)
      .set('Cookie', dueno.cookie)
      .send({ estado: 'DESACTIVADO' })
      .expect(200);
    const con = (peticion: request.Test) => peticion.set('Cookie', dueno.cookie);

    const registro = await con(http().post('/productos'))
      .send({ nombre: 'Nuevo', precio: '3' })
      .expect(201);
    await con(http().get(`/productos/${registro.body.id}`)).expect(200);
    await con(http().patch(`/productos/${registro.body.id}`))
      .send({ nombre: 'Editado' })
      .expect(200);
    await con(http().put(`/productos/${registro.body.id}/estado`))
      .send({ estado: 'DESACTIVADO' })
      .expect(200);
    await con(http().put(`/productos/${registro.body.id}/publicacion`))
      .send({ publicado: true })
      .expect(200);
  });

  it('escenario 26: al dejar de ser Negocio/Vendedor pierde la gestión de inmediato y los productos conservan todo', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com', {
      estado: 'DESACTIVADO',
      publicado: true,
    });
    const antes = await filaProducto(ctx, dueno.productoId);

    await http()
      .put(`/usuarios/${dueno.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'CLIENTE' })
      .expect(200);

    const con = (peticion: request.Test) => peticion.set('Cookie', dueno.cookie);
    await con(http().post('/productos')).send({ nombre: 'Otro' }).expect(403);
    await con(http().get(`/productos/${dueno.productoId}`)).expect(403);
    await con(http().patch(`/productos/${dueno.productoId}`))
      .send({ nombre: 'X' })
      .expect(403);
    await con(http().put(`/productos/${dueno.productoId}/estado`))
      .send({ estado: 'ACTIVO' })
      .expect(403);
    await con(http().put(`/productos/${dueno.productoId}/publicacion`))
      .send({ publicado: false })
      .expect(403);

    expect(await filaProducto(ctx, dueno.productoId)).toEqual(antes);
  });

  it('escenario 26: al recuperar el rol Negocio/Vendedor vuelve a gestionar los mismos productos', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const dueno = await crearVendedorConProducto(ctx, 'dueno@ejemplo.com');
    await http()
      .put(`/usuarios/${dueno.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'CLIENTE' })
      .expect(200);
    await http()
      .patch(`/productos/${dueno.productoId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'X' })
      .expect(403);

    await http()
      .put(`/usuarios/${dueno.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'NEGOCIO_VENDEDOR' })
      .expect(200);

    const res = await http()
      .patch(`/productos/${dueno.productoId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'De vuelta' })
      .expect(200);
    expect(res.body).toMatchObject({ nombre: 'De vuelta', negocioId: dueno.negocioId });
  });
});
