import request from 'supertest';
import { UsuarioRepositorioTypeorm } from '../../../src/modules/usuarios/infraestructura/usuario-repositorio.typeorm';
import { UsuarioEntidad } from '../../../src/modules/usuarios/infraestructura/usuario.entidad';
import { UltimoAdministrador } from '../../../src/modules/usuarios/dominio/errores';
import { Rol } from '../../../src/modules/usuarios/dominio/rol';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { crearUsuarioConSesion, eventosDe } from '../soporte/usuarios';

// HU-04 · RF-04, RF-96 · FR-008, FR-011, FR-014, FR-014b · quickstart escenarios 16 a 20
describe('Roles y cambio de rol', () => {
  let ctx: AplicacionDePrueba;

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());
  const cambiarRol = (cookie: string, id: string, rol: unknown) =>
    http().put(`/usuarios/${id}/rol`).set('Cookie', cookie).send({ rol });

  it.each(['CLIENTE', 'NEGOCIO_VENDEDOR', 'REPARTIDOR'])(
    'escenario 16/17: el rol %s puede cerrar su sesión (permitida) pero no cambiar roles (403)',
    async (rol) => {
      const objetivo = await crearUsuarioConSesion(ctx, 'objetivo@ejemplo.com');
      const actor = await crearUsuarioConSesion(ctx, `${rol.toLowerCase()}@ejemplo.com`, rol);

      await cambiarRol(actor.cookie, objetivo.id, 'ADMINISTRADOR').expect(403);

      const filas = await ctx.dataSource.query('SELECT rol FROM usuarios WHERE id = $1', [
        objetivo.id,
      ]);
      expect(filas[0].rol).toBe('CLIENTE');
      const rechazos = await eventosDe(ctx, 'ACCESO_RECHAZADO');
      expect(rechazos).toHaveLength(1);
      expect(rechazos[0].usuario_id).toBe(actor.id);
      expect(rechazos[0].detalle).toMatchObject({ motivo: 'ROL' });
      await http().delete('/auth/sesion').set('Cookie', actor.cookie).expect(204);
    },
  );

  it('escenario 16: el Administrador sí puede cambiar el rol de otro usuario', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const objetivo = await crearUsuarioConSesion(ctx, 'objetivo@ejemplo.com');

    const res = await cambiarRol(admin.cookie, objetivo.id, 'NEGOCIO_VENDEDOR').expect(200);

    expect(res.body).toEqual({ id: objetivo.id, rol: 'NEGOCIO_VENDEDOR' });
  });

  it('escenario 18: el nuevo rol rige en la siguiente solicitud del afectado, sin reiniciar sesión', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const objetivo = await crearUsuarioConSesion(ctx, 'objetivo@ejemplo.com');
    const antes = await http().get('/prueba/protegida').set('Cookie', objetivo.cookie).expect(200);
    expect(antes.body.actor.rol).toBe('CLIENTE');

    await cambiarRol(admin.cookie, objetivo.id, 'REPARTIDOR').expect(200);

    const despues = await http()
      .get('/prueba/protegida')
      .set('Cookie', objetivo.cookie)
      .expect(200);
    expect(despues.body.actor.rol).toBe('REPARTIDOR');
    const cambios = await eventosDe(ctx, 'ROL_CAMBIADO');
    expect(cambios).toHaveLength(1);
    expect(cambios[0].usuario_id).toBe(admin.id);
    expect(cambios[0].detalle).toMatchObject({
      usuarioAfectado: objetivo.id,
      rolAnterior: 'CLIENTE',
      rolNuevo: 'REPARTIDOR',
    });
  });

  it('un Administrador degradado pierde de inmediato el acceso de Administrador', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const otroAdmin = await crearUsuarioConSesion(ctx, 'otro@ejemplo.com', 'ADMINISTRADOR');

    await cambiarRol(admin.cookie, otroAdmin.id, 'CLIENTE').expect(200);

    await cambiarRol(otroAdmin.cookie, admin.id, 'CLIENTE').expect(403);
    const filas = await ctx.dataSource.query('SELECT rol FROM usuarios WHERE id = $1', [admin.id]);
    expect(filas[0].rol).toBe('ADMINISTRADOR');
  });

  it('escenario 19: un Administrador no puede cambiar su propio rol (403)', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    await crearUsuarioConSesion(ctx, 'otro@ejemplo.com', 'ADMINISTRADOR');

    await cambiarRol(admin.cookie, admin.id, 'CLIENTE').expect(403);

    const filas = await ctx.dataSource.query('SELECT rol FROM usuarios WHERE id = $1', [admin.id]);
    expect(filas[0].rol).toBe('ADMINISTRADOR');
  });

  it('escenario 20: el repositorio no deja al sistema sin Administradores', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const repositorio = new UsuarioRepositorioTypeorm(
      ctx.dataSource.getRepository(UsuarioEntidad),
      ctx.dataSource,
    );

    await expect(repositorio.cambiarRol(admin.id, Rol.CLIENTE, new Date())).rejects.toBeInstanceOf(
      UltimoAdministrador,
    );

    const filas = await ctx.dataSource.query(`SELECT 1 FROM usuarios WHERE rol = 'ADMINISTRADOR'`);
    expect(filas).toHaveLength(1);
  });

  it('sin sesión → 401; con sesión pero rol inválido → 400; usuario inexistente → 404', async () => {
    const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
    const objetivo = await crearUsuarioConSesion(ctx, 'objetivo@ejemplo.com');

    await http().put(`/usuarios/${objetivo.id}/rol`).send({ rol: 'CLIENTE' }).expect(401);
    await cambiarRol(admin.cookie, objetivo.id, 'SUPERUSUARIO').expect(400);
    await cambiarRol(admin.cookie, objetivo.id, 123).expect(400);
    await cambiarRol(admin.cookie, '00000000-0000-4000-8000-000000000000', 'CLIENTE').expect(404);
    await cambiarRol(admin.cookie, 'no-es-un-uuid', 'CLIENTE').expect(404);
  });

  it('un cliente sin sesión en la ruta de roles queda registrado como SIN_SESION', async () => {
    const objetivo = await crearUsuarioConSesion(ctx, 'objetivo@ejemplo.com');

    await http().put(`/usuarios/${objetivo.id}/rol`).send({ rol: 'CLIENTE' }).expect(401);

    const rechazos = await eventosDe(ctx, 'ACCESO_RECHAZADO');
    expect(rechazos.at(-1).detalle).toMatchObject({ motivo: 'SIN_SESION' });
  });
});
