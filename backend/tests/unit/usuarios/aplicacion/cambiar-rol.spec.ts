import { CambiarRolUsuario } from '../../../../src/modules/usuarios/aplicacion/cambiar-rol-usuario';
import { RegistrarUsuario } from '../../../../src/modules/usuarios/aplicacion/registrar-usuario';
import { Actor } from '../../../../src/modules/usuarios/dominio/actor';
import {
  AccesoDenegado,
  DatosInvalidos,
  UltimoAdministrador,
  UsuarioNoEncontrado,
} from '../../../../src/modules/usuarios/dominio/errores';
import {
  MotivoRechazo,
  TipoEventoSeguridad,
} from '../../../../src/modules/usuarios/dominio/eventos-seguridad';
import { Rol } from '../../../../src/modules/usuarios/dominio/rol';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { AuditoriaEnMemoria, HashFalso, UsuarioRepositorioMemoria } from '../soporte/dobles';

// HU-04 · RF-04, RF-96 · FR-011, FR-014, FR-014b
async function montar() {
  const reloj = new RelojSimulado();
  const usuarios = new UsuarioRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const registrar = new RegistrarUsuario(usuarios, new HashFalso(), reloj, auditoria);
  const crear = async (correo: string, rol: Rol = Rol.CLIENTE): Promise<Actor> => {
    const { id } = await registrar.ejecutar({
      correo,
      contrasena: 'contrasena-valida',
      nombreCompleto: 'Usuario',
    });
    if (rol !== Rol.CLIENTE) {
      const u = (await usuarios.buscarPorId(id))!;
      u.cambiarRol(rol, reloj.ahora());
    }
    return { usuarioId: id, rol };
  };
  const admin = await crear('admin@ejemplo.com', Rol.ADMINISTRADOR);
  const cliente = await crear('cliente@ejemplo.com');
  auditoria.eventos.length = 0;
  return {
    reloj,
    usuarios,
    auditoria,
    crear,
    admin,
    cliente,
    caso: new CambiarRolUsuario(usuarios, reloj, auditoria),
  };
}

describe('CambiarRolUsuario', () => {
  it('un Administrador cambia el rol de otro usuario y emite ROL_CAMBIADO', async () => {
    const m = await montar();

    const resultado = await m.caso.ejecutar({
      actor: m.admin,
      usuarioId: m.cliente.usuarioId,
      rol: Rol.REPARTIDOR,
    });

    expect(resultado).toEqual({ id: m.cliente.usuarioId, rol: Rol.REPARTIDOR });
    expect((await m.usuarios.buscarPorId(m.cliente.usuarioId))?.rol).toBe(Rol.REPARTIDOR);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ROL_CAMBIADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(m.admin.usuarioId);
    expect(eventos[0].detalle).toMatchObject({
      usuarioAfectado: m.cliente.usuarioId,
      rolAnterior: Rol.CLIENTE,
      rolNuevo: Rol.REPARTIDOR,
    });
  });

  it.each([Rol.CLIENTE, Rol.NEGOCIO_VENDEDOR, Rol.REPARTIDOR])(
    'rechaza al rol %s con AccesoDenegado, motivo ROL, sin cambiar nada',
    async (rol) => {
      const m = await montar();
      const actor = await m.crear(`actor-${rol}@ejemplo.com`, rol);
      m.auditoria.eventos.length = 0;

      await expect(
        m.caso.ejecutar({ actor, usuarioId: m.cliente.usuarioId, rol: Rol.ADMINISTRADOR }),
      ).rejects.toThrow(AccesoDenegado);

      expect((await m.usuarios.buscarPorId(m.cliente.usuarioId))?.rol).toBe(Rol.CLIENTE);
      const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
      expect(eventos).toHaveLength(1);
      expect(eventos[0].usuarioId).toBe(actor.usuarioId);
      expect(eventos[0].detalle).toMatchObject({ motivo: MotivoRechazo.ROL });
      expect(m.auditoria.deTipo(TipoEventoSeguridad.ROL_CAMBIADO)).toHaveLength(0);
    },
  );

  it('un Administrador no puede cambiar su propio rol', async () => {
    const m = await montar();
    await m.crear('otro-admin@ejemplo.com', Rol.ADMINISTRADOR);

    await expect(
      m.caso.ejecutar({ actor: m.admin, usuarioId: m.admin.usuarioId, rol: Rol.CLIENTE }),
    ).rejects.toThrow(AccesoDenegado);

    expect((await m.usuarios.buscarPorId(m.admin.usuarioId))?.rol).toBe(Rol.ADMINISTRADOR);
    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)).toHaveLength(1);
  });

  it('no permite dejar al sistema sin Administrador y emite ACCESO_RECHAZADO', async () => {
    const m = await montar();
    // Actor administrador cuyo rol cambió después de validar su sesión: ya no es el último.
    const otro = await m.crear('otro-admin@ejemplo.com', Rol.ADMINISTRADOR);
    await m.caso.ejecutar({ actor: m.admin, usuarioId: otro.usuarioId, rol: Rol.CLIENTE });
    m.auditoria.eventos.length = 0;

    await expect(
      m.caso.ejecutar({ actor: otro, usuarioId: m.admin.usuarioId, rol: Rol.CLIENTE }),
    ).rejects.toThrow(UltimoAdministrador);

    expect((await m.usuarios.buscarPorId(m.admin.usuarioId))?.rol).toBe(Rol.ADMINISTRADOR);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].detalle).toMatchObject({
      motivo: MotivoRechazo.ROL,
      razon: 'ULTIMO_ADMINISTRADOR',
    });
  });

  it('con otro Administrador presente sí se puede quitar un rol de Administrador', async () => {
    const m = await montar();
    const otro = await m.crear('otro-admin@ejemplo.com', Rol.ADMINISTRADOR);

    await expect(
      m.caso.ejecutar({ actor: m.admin, usuarioId: otro.usuarioId, rol: Rol.CLIENTE }),
    ).resolves.toEqual({ id: otro.usuarioId, rol: Rol.CLIENTE });
  });

  it('rechaza un rol no válido con DatosInvalidos y no cambia nada', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: m.admin, usuarioId: m.cliente.usuarioId, rol: 'SUPERUSUARIO' }),
    ).rejects.toThrow(DatosInvalidos);

    expect((await m.usuarios.buscarPorId(m.cliente.usuarioId))?.rol).toBe(Rol.CLIENTE);
  });

  it.each(['00000000-0000-4000-8000-000000000000', 'no-es-un-uuid'])(
    'un usuario inexistente (%s) → UsuarioNoEncontrado',
    async (id) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({ actor: m.admin, usuarioId: id, rol: Rol.CLIENTE }),
      ).rejects.toThrow(UsuarioNoEncontrado);
    },
  );

  it('un actor no autenticado se rechaza con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: undefined, usuarioId: m.cliente.usuarioId, rol: Rol.CLIENTE }),
    ).rejects.toThrow();

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });
});
