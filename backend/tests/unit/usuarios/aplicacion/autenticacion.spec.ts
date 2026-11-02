import { CerrarSesion } from '../../../../src/modules/usuarios/aplicacion/cerrar-sesion';
import { IniciarSesion } from '../../../../src/modules/usuarios/aplicacion/iniciar-sesion';
import { ParametrosSeguridad } from '../../../../src/modules/usuarios/aplicacion/parametros-seguridad';
import { RegistrarUsuario } from '../../../../src/modules/usuarios/aplicacion/registrar-usuario';
import { ValidarSesion } from '../../../../src/modules/usuarios/aplicacion/validar-sesion';
import {
  AccesoDenegado,
  CorreoYaRegistrado,
  CredencialesInvalidas,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/usuarios/dominio/errores';
import {
  MotivoRechazo,
  TipoEventoSeguridad,
} from '../../../../src/modules/usuarios/dominio/eventos-seguridad';
import { Rol } from '../../../../src/modules/usuarios/dominio/rol';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import {
  AuditoriaEnMemoria,
  HashFalso,
  IntentoAccesoRepositorioMemoria,
  SesionRepositorioMemoria,
  UsuarioRepositorioMemoria,
} from '../soporte/dobles';

const PARAMETROS: ParametrosSeguridad = {
  inactividadMinutos: 30,
  intentosMaximos: 5,
  bloqueoMinutos: 15,
};

function montar() {
  const reloj = new RelojSimulado();
  const usuarios = new UsuarioRepositorioMemoria();
  const sesiones = new SesionRepositorioMemoria();
  const intentos = new IntentoAccesoRepositorioMemoria();
  const hash = new HashFalso();
  const auditoria = new AuditoriaEnMemoria();
  return {
    reloj,
    usuarios,
    sesiones,
    intentos,
    auditoria,
    registrar: new RegistrarUsuario(usuarios, hash, reloj, auditoria),
    iniciar: new IniciarSesion(usuarios, sesiones, intentos, hash, reloj, auditoria, PARAMETROS),
    cerrar: new CerrarSesion(sesiones, reloj, auditoria),
    validar: new ValidarSesion(sesiones, usuarios, reloj, PARAMETROS),
  };
}

const DATOS = {
  correo: 'ana@ejemplo.com',
  contrasena: 'contrasena-valida',
  nombreCompleto: 'Ana Pérez',
};

describe('RegistrarUsuario (HU-01, FR-001, FR-002, FR-013, FR-014)', () => {
  it('crea el usuario con rol CLIENTE y emite USUARIO_REGISTRADO con su id', async () => {
    const m = montar();

    const resultado = await m.registrar.ejecutar(DATOS);

    expect(resultado).toEqual({
      id: expect.any(String),
      correo: 'ana@ejemplo.com',
      nombreCompleto: 'Ana Pérez',
      rol: Rol.CLIENTE,
    });
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.USUARIO_REGISTRADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(resultado.id);
    expect(eventos[0].ocurridoEn).toEqual(m.reloj.ahora());
  });

  it('guarda solo el hash de la contraseña y nunca la envía a auditoría', async () => {
    const m = montar();

    await m.registrar.ejecutar(DATOS);

    const guardado = await m.usuarios.buscarPorCorreo('ana@ejemplo.com');
    expect(guardado?.credencial).not.toBe(DATOS.contrasena);
    expect(JSON.stringify(m.auditoria.eventos)).not.toContain(DATOS.contrasena);
  });

  it('rechaza un correo repetido sin crear otro usuario ni emitir evento', async () => {
    const m = montar();
    await m.registrar.ejecutar(DATOS);

    await expect(m.registrar.ejecutar({ ...DATOS, correo: ' ANA@ejemplo.com ' })).rejects.toThrow(
      CorreoYaRegistrado,
    );

    expect(m.usuarios.usuarios.size).toBe(1);
    expect(m.auditoria.deTipo(TipoEventoSeguridad.USUARIO_REGISTRADO)).toHaveLength(1);
  });

  it('rechaza datos inválidos indicando los campos y sin crear el usuario', async () => {
    const m = montar();

    await expect(
      m.registrar.ejecutar({ correo: 'x', contrasena: '123', nombreCompleto: '' }),
    ).rejects.toBeInstanceOf(DatosInvalidos);

    expect(m.usuarios.usuarios.size).toBe(0);
  });
});

describe('IniciarSesion (HU-02, FR-003, FR-003c, FR-013)', () => {
  async function conUsuario() {
    const m = montar();
    const usuario = await m.registrar.ejecutar(DATOS);
    m.auditoria.eventos.length = 0;
    return { m, usuario };
  }

  it('con credenciales correctas devuelve un identificador y emite SESION_INICIADA', async () => {
    const { m, usuario } = await conUsuario();

    const resultado = await m.iniciar.ejecutar({
      correo: 'ANA@ejemplo.com',
      contrasena: DATOS.contrasena,
    });

    expect(resultado.usuario).toEqual({
      id: usuario.id,
      correo: 'ana@ejemplo.com',
      rol: Rol.CLIENTE,
    });
    expect(resultado.identificador.length).toBeGreaterThanOrEqual(43);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.SESION_INICIADA);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(usuario.id);
    expect(JSON.stringify(eventos[0])).not.toContain(resultado.identificador);
  });

  it('no guarda el identificador de sesión, solo su huella', async () => {
    const { m } = await conUsuario();

    const { identificador } = await m.iniciar.ejecutar({
      correo: DATOS.correo,
      contrasena: DATOS.contrasena,
    });

    expect([...m.sesiones.sesiones.keys()]).not.toContain(identificador);
  });

  it('dos inicios de sesión crean dos sesiones independientes', async () => {
    const { m } = await conUsuario();
    const entrada = { correo: DATOS.correo, contrasena: DATOS.contrasena };

    const a = await m.iniciar.ejecutar(entrada);
    const b = await m.iniciar.ejecutar(entrada);

    expect(a.identificador).not.toBe(b.identificador);
    expect(m.sesiones.sesiones.size).toBe(2);
    await m.cerrar.ejecutar({
      actor: await m.validar.ejecutar(a.identificador),
      identificador: a.identificador,
    });
    await expect(m.validar.ejecutar(a.identificador)).rejects.toThrow(SesionInvalida);
    await expect(m.validar.ejecutar(b.identificador)).resolves.toMatchObject({ rol: Rol.CLIENTE });
  });

  it('con contraseña incorrecta lanza CredencialesInvalidas y emite ACCESO_RECHAZADO', async () => {
    const { m, usuario } = await conUsuario();

    await expect(
      m.iniciar.ejecutar({ correo: DATOS.correo, contrasena: 'incorrecta-123' }),
    ).rejects.toThrow(CredencialesInvalidas);

    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(usuario.id);
    expect(eventos[0].detalle).toMatchObject({ motivo: MotivoRechazo.CREDENCIALES });
    expect(JSON.stringify(eventos)).not.toContain('incorrecta-123');
    expect(m.sesiones.sesiones.size).toBe(0);
  });

  it('con un correo inexistente responde exactamente igual y registra el evento sin usuario', async () => {
    const { m } = await conUsuario();
    const intentar = (entrada: { correo: string; contrasena: string }) =>
      m.iniciar.ejecutar(entrada).catch((e: Error) => e);

    const conocido = await intentar({ correo: DATOS.correo, contrasena: 'incorrecta-123' });
    const desconocido = await intentar({
      correo: 'nadie@ejemplo.com',
      contrasena: 'incorrecta-123',
    });

    expect(desconocido).toBeInstanceOf(CredencialesInvalidas);
    expect((desconocido as Error).message).toBe((conocido as Error).message);
    const rechazos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(rechazos[1].usuarioId ?? null).toBeNull();
  });

  it('bloquea tras 5 fallos: rechaza incluso la contraseña correcta, igual que un fallo', async () => {
    const { m } = await conUsuario();
    const fallo = () =>
      m.iniciar.ejecutar({ correo: DATOS.correo, contrasena: 'incorrecta-123' }).catch((e) => e);

    const mensajes = [];
    for (let i = 0; i < 5; i++) mensajes.push((await fallo()).message);
    const conCorrecta = await m.iniciar
      .ejecutar({ correo: DATOS.correo, contrasena: DATOS.contrasena })
      .catch((e) => e);

    expect(conCorrecta).toBeInstanceOf(CredencialesInvalidas);
    expect(conCorrecta.message).toBe(mensajes[0]);
    expect(m.auditoria.deTipo(TipoEventoSeguridad.BLOQUEO_TEMPORAL)).toHaveLength(1);
    expect(m.sesiones.sesiones.size).toBe(0);
  });

  it('pasados 15 minutos, la contraseña correcta vuelve a funcionar', async () => {
    const { m } = await conUsuario();
    for (let i = 0; i < 5; i++) {
      await m.iniciar
        .ejecutar({ correo: DATOS.correo, contrasena: 'incorrecta-123' })
        .catch(() => undefined);
    }

    m.reloj.avanzarMinutos(15);

    await expect(
      m.iniciar.ejecutar({ correo: DATOS.correo, contrasena: DATOS.contrasena }),
    ).resolves.toMatchObject({ usuario: { correo: DATOS.correo } });
  });

  it('el bloqueo de un correo inexistente es indistinguible y también emite BLOQUEO_TEMPORAL', async () => {
    const { m } = await conUsuario();
    for (let i = 0; i < 5; i++) {
      await m.iniciar
        .ejecutar({ correo: 'nadie@ejemplo.com', contrasena: 'incorrecta-123' })
        .catch(() => undefined);
    }

    await expect(
      m.iniciar.ejecutar({ correo: 'nadie@ejemplo.com', contrasena: DATOS.contrasena }),
    ).rejects.toThrow(CredencialesInvalidas);
    expect(m.auditoria.deTipo(TipoEventoSeguridad.BLOQUEO_TEMPORAL)).toHaveLength(1);
  });

  it('un acierto antes del límite reinicia el conteo de fallos', async () => {
    const { m } = await conUsuario();
    const fallo = () =>
      m.iniciar
        .ejecutar({ correo: DATOS.correo, contrasena: 'incorrecta-123' })
        .catch(() => undefined);
    for (let i = 0; i < 4; i++) await fallo();
    await m.iniciar.ejecutar({ correo: DATOS.correo, contrasena: DATOS.contrasena });

    for (let i = 0; i < 4; i++) await fallo();

    await expect(
      m.iniciar.ejecutar({ correo: DATOS.correo, contrasena: DATOS.contrasena }),
    ).resolves.toBeDefined();
  });
});

describe('ValidarSesion (FR-003b, FR-004, FR-007)', () => {
  async function conSesion() {
    const m = montar();
    await m.registrar.ejecutar(DATOS);
    const { identificador } = await m.iniciar.ejecutar({
      correo: DATOS.correo,
      contrasena: DATOS.contrasena,
    });
    return { m, identificador };
  }

  it('devuelve el actor con su rol', async () => {
    const { m, identificador } = await conSesion();

    await expect(m.validar.ejecutar(identificador)).resolves.toEqual({
      usuarioId: expect.any(String),
      rol: Rol.CLIENTE,
    });
  });

  it.each([undefined, '', 'desconocido'])('rechaza el identificador %p', async (valor) => {
    const { m } = await conSesion();

    await expect(m.validar.ejecutar(valor)).rejects.toThrow(SesionInvalida);
  });

  it('rechaza una sesión inactiva por más de 30 minutos', async () => {
    const { m, identificador } = await conSesion();

    m.reloj.avanzarMinutos(31);

    await expect(m.validar.ejecutar(identificador)).rejects.toThrow(SesionInvalida);
  });

  it('una solicitud activa renueva la inactividad', async () => {
    const { m, identificador } = await conSesion();

    m.reloj.avanzarMinutos(20);
    await m.validar.ejecutar(identificador);
    m.reloj.avanzarMinutos(20);

    await expect(m.validar.ejecutar(identificador)).resolves.toBeDefined();
  });

  it('lee el rol vigente del usuario en cada solicitud', async () => {
    const { m, identificador } = await conSesion();
    const actorAntes = await m.validar.ejecutar(identificador);
    const usuario = await m.usuarios.buscarPorId(actorAntes.usuarioId);
    usuario!.cambiarRol(Rol.REPARTIDOR, m.reloj.ahora());
    await m.usuarios.actualizar(usuario!);

    await expect(m.validar.ejecutar(identificador)).resolves.toMatchObject({ rol: Rol.REPARTIDOR });
  });
});

describe('CerrarSesion (HU-02, FR-006, SC-005)', () => {
  async function conSesion() {
    const m = montar();
    await m.registrar.ejecutar(DATOS);
    const { identificador } = await m.iniciar.ejecutar({
      correo: DATOS.correo,
      contrasena: DATOS.contrasena,
    });
    const actor = await m.validar.ejecutar(identificador);
    m.auditoria.eventos.length = 0;
    return { m, identificador, actor };
  }

  it('cierra la sesión propia, emite SESION_CERRADA y la sesión deja de ser válida', async () => {
    const { m, identificador, actor } = await conSesion();

    await m.cerrar.ejecutar({ actor, identificador });

    await expect(m.validar.ejecutar(identificador)).rejects.toThrow(SesionInvalida);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.SESION_CERRADA);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe(actor.usuarioId);
  });

  it('rechaza cerrar una sesión ajena con ACCESO_RECHAZADO por PERTENENCIA', async () => {
    const { m, identificador } = await conSesion();
    const intruso = { usuarioId: 'otro-usuario', rol: Rol.CLIENTE };

    await expect(m.cerrar.ejecutar({ actor: intruso, identificador })).rejects.toThrow(
      AccesoDenegado,
    );

    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].detalle).toMatchObject({ motivo: MotivoRechazo.PERTENENCIA });
    await expect(m.validar.ejecutar(identificador)).resolves.toBeDefined();
  });
});
