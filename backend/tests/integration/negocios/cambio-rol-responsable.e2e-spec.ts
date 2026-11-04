import request from 'supertest';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearVendedorConNegocio, filaNegocio } from '../soporte/negocios';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// FR-016 · RF-04 · quickstart escenario 20
describe('Cambio de rol del responsable de un negocio', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  it('al dejar de ser Negocio/Vendedor pierde la gestión de inmediato y el negocio conserva todo', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com', {
      ubicacion: 'Av. Principal 1',
    });
    await http()
      .patch(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'Antes' })
      .expect(200);
    const antes = await filaNegocio(ctx, dueno.negocioId);

    await http()
      .put(`/usuarios/${dueno.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'CLIENTE' })
      .expect(200);

    await http()
      .patch(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'Después' })
      .expect(403);
    await http()
      .put(`/negocios/${dueno.negocioId}/ubicacion`)
      .set('Cookie', dueno.cookie)
      .send({ ubicacion: 'X' })
      .expect(403);
    await http()
      .put(`/negocios/${dueno.negocioId}/estado`)
      .set('Cookie', dueno.cookie)
      .send({ estado: 'DESACTIVADO' })
      .expect(403);
    await http().post('/negocios').set('Cookie', dueno.cookie).send({ nombre: 'Otro' }).expect(403);

    // Conserva información, estado, ubicación y asociación; sigue siendo consultable.
    expect(await filaNegocio(ctx, dueno.negocioId)).toEqual(antes);
    const consulta = await http()
      .get(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .expect(200);
    expect(consulta.body).toMatchObject({
      nombre: 'Antes',
      estado: 'ACTIVO',
      ubicacion: 'Av. Principal 1',
    });
  });

  it('al recuperar el rol Negocio/Vendedor vuelve a gestionar el mismo negocio', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const dueno = await crearVendedorConNegocio(ctx, 'dueno@ejemplo.com');
    await http()
      .put(`/usuarios/${dueno.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'CLIENTE' })
      .expect(200);
    await http()
      .patch(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'X' })
      .expect(403);

    await http()
      .put(`/usuarios/${dueno.id}/rol`)
      .set('Cookie', admin.cookie)
      .send({ rol: 'NEGOCIO_VENDEDOR' })
      .expect(200);

    const res = await http()
      .patch(`/negocios/${dueno.negocioId}`)
      .set('Cookie', dueno.cookie)
      .send({ nombre: 'De vuelta' })
      .expect(200);
    expect(res.body.nombre).toBe('De vuelta');
    // Sigue limitado a un negocio por usuario.
    await http().post('/negocios').set('Cookie', dueno.cookie).send({ nombre: 'Otro' }).expect(409);
  });
});
