import { ActualizarPerfil } from '../../../../src/modules/usuarios/aplicacion/actualizar-perfil';
import { ObtenerPerfil } from '../../../../src/modules/usuarios/aplicacion/obtener-perfil';
import { RegistrarUsuario } from '../../../../src/modules/usuarios/aplicacion/registrar-usuario';
import { Actor } from '../../../../src/modules/usuarios/dominio/actor';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/usuarios/dominio/errores';
import {
  MotivoRechazo,
  TipoEventoSeguridad,
} from '../../../../src/modules/usuarios/dominio/eventos-seguridad';
import { Rol } from '../../../../src/modules/usuarios/dominio/rol';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { AuditoriaEnMemoria, HashFalso, UsuarioRepositorioMemoria } from '../soporte/dobles';

// HU-03 · RF-03 · FR-005, FR-006, FR-012
async function montar() {
  const reloj = new RelojSimulado();
  const usuarios = new UsuarioRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const registrar = new RegistrarUsuario(usuarios, new HashFalso(), reloj, auditoria);
  const ana = await registrar.ejecutar({
    correo: 'ana@ejemplo.com',
    contrasena: 'contrasena-valida',
    nombreCompleto: 'Ana Pérez',
    telefono: '999 111 222',
  });
  const luis = await registrar.ejecutar({
    correo: 'luis@ejemplo.com',
    contrasena: 'contrasena-valida',
    nombreCompleto: 'Luis Gómez',
  });
  auditoria.eventos.length = 0;
  const actorAna: Actor = { usuarioId: ana.id, rol: Rol.CLIENTE };
  return {
    reloj,
    usuarios,
    auditoria,
    ana,
    luis,
    actorAna,
    obtener: new ObtenerPerfil(usuarios, reloj, auditoria),
    actualizar: new ActualizarPerfil(usuarios, reloj, auditoria),
  };
}

describe('ObtenerPerfil', () => {
  it('devuelve el perfil propio sin credenciales', async () => {
    const m = await montar();

    const perfil = await m.obtener.ejecutar({ actor: m.actorAna, usuarioId: m.ana.id });

    expect(perfil).toEqual({
      id: m.ana.id,
      correo: 'ana@ejemplo.com',
      nombreCompleto: 'Ana Pérez',
      telefono: '999 111 222',
      rol: Rol.CLIENTE,
    });
    expect(JSON.stringify(perfil)).not.toMatch(/credencial|hash|contrasena/i);
  });

  it('rechaza el perfil de otro usuario con ACCESO_RECHAZADO por PERTENENCIA', async () => {
    const m = await montar();

    await expect(m.obtener.ejecutar({ actor: m.actorAna, usuarioId: m.luis.id })).rejects.toThrow(
      AccesoDenegado,
    );

    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(m.ana.id);
    expect(eventos[0].detalle).toMatchObject({ motivo: MotivoRechazo.PERTENENCIA });
  });

  it('un Administrador tampoco ve el perfil ajeno por esta operación', async () => {
    const m = await montar();
    const admin: Actor = { usuarioId: m.luis.id, rol: Rol.ADMINISTRADOR };

    await expect(m.obtener.ejecutar({ actor: admin, usuarioId: m.ana.id })).rejects.toThrow(
      AccesoDenegado,
    );
  });

  it('sin actor se rechaza como sesión inválida y se registra SIN_SESION', async () => {
    const m = await montar();

    await expect(m.obtener.ejecutar({ actor: undefined, usuarioId: m.ana.id })).rejects.toThrow(
      SesionInvalida,
    );

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });
});

describe('ActualizarPerfil', () => {
  it('actualiza nombre y teléfono, emite PERFIL_ACTUALIZADO y devuelve el perfil nuevo', async () => {
    const m = await montar();

    const perfil = await m.actualizar.ejecutar({
      actor: m.actorAna,
      usuarioId: m.ana.id,
      cambios: { nombreCompleto: 'Ana María Pérez', telefono: '+51 900 000 000' },
    });

    expect(perfil).toMatchObject({
      nombreCompleto: 'Ana María Pérez',
      telefono: '+51 900 000 000',
    });
    expect((await m.usuarios.buscarPorId(m.ana.id))?.nombreCompleto).toBe('Ana María Pérez');
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.PERFIL_ACTUALIZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(m.ana.id);
    expect(eventos[0].detalle).toMatchObject({ campos: ['nombreCompleto', 'telefono'] });
  });

  it('permite cambiar solo un campo y borrar el teléfono', async () => {
    const m = await montar();

    const perfil = await m.actualizar.ejecutar({
      actor: m.actorAna,
      usuarioId: m.ana.id,
      cambios: { telefono: null },
    });

    expect(perfil.telefono).toBeNull();
    expect(perfil.nombreCompleto).toBe('Ana Pérez');
  });

  it('datos inválidos → DatosInvalidos, sin cambios y sin evento', async () => {
    const m = await montar();

    await expect(
      m.actualizar.ejecutar({
        actor: m.actorAna,
        usuarioId: m.ana.id,
        cambios: { nombreCompleto: '   ', telefono: 'abc' },
      }),
    ).rejects.toThrow(DatosInvalidos);

    const guardado = await m.usuarios.buscarPorId(m.ana.id);
    expect(guardado?.nombreCompleto).toBe('Ana Pérez');
    expect(guardado?.telefono).toBe('999 111 222');
    expect(m.auditoria.deTipo(TipoEventoSeguridad.PERFIL_ACTUALIZADO)).toHaveLength(0);
  });

  it('el correo y el rol no son editables aunque lleguen en los cambios', async () => {
    const m = await montar();

    await m.actualizar.ejecutar({
      actor: m.actorAna,
      usuarioId: m.ana.id,
      cambios: {
        nombreCompleto: 'Nuevo Nombre',
        correo: 'otro@ejemplo.com',
        rol: Rol.ADMINISTRADOR,
      } as never,
    });

    const guardado = await m.usuarios.buscarPorId(m.ana.id);
    expect(guardado?.correo).toBe('ana@ejemplo.com');
    expect(guardado?.rol).toBe(Rol.CLIENTE);
  });

  it('no permite modificar el perfil de otro usuario', async () => {
    const m = await montar();

    await expect(
      m.actualizar.ejecutar({
        actor: m.actorAna,
        usuarioId: m.luis.id,
        cambios: { nombreCompleto: 'Hackeado' },
      }),
    ).rejects.toThrow(AccesoDenegado);

    expect((await m.usuarios.buscarPorId(m.luis.id))?.nombreCompleto).toBe('Luis Gómez');
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].detalle).toMatchObject({ motivo: MotivoRechazo.PERTENENCIA });
  });
});
