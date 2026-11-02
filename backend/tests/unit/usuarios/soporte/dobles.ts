import { EventoSeguridad, RegistroEventosSeguridad } from '../../../../src/modules/auditoria';
import { HashCredenciales } from '../../../../src/modules/usuarios/aplicacion/puertos/hash-credenciales';
import { IntentoAccesoRepositorio } from '../../../../src/modules/usuarios/aplicacion/puertos/intento-acceso-repositorio';
import { SesionRepositorio } from '../../../../src/modules/usuarios/aplicacion/puertos/sesion-repositorio';
import { UsuarioRepositorio } from '../../../../src/modules/usuarios/aplicacion/puertos/usuario-repositorio';
import {
  CorreoYaRegistrado,
  UltimoAdministrador,
  UsuarioNoEncontrado,
} from '../../../../src/modules/usuarios/dominio/errores';
import { IntentoAcceso } from '../../../../src/modules/usuarios/dominio/intento-acceso';
import { Rol } from '../../../../src/modules/usuarios/dominio/rol';
import { Sesion } from '../../../../src/modules/usuarios/dominio/sesion';
import { Usuario } from '../../../../src/modules/usuarios/dominio/usuario';

export class HashFalso implements HashCredenciales {
  async hashear(contrasena: string): Promise<string> {
    return `hash:${contrasena}`;
  }
  async verificar(contrasena: string, hash: string): Promise<boolean> {
    return hash === `hash:${contrasena}`;
  }
}

export class AuditoriaEnMemoria implements RegistroEventosSeguridad {
  readonly eventos: EventoSeguridad[] = [];
  async registrar(evento: EventoSeguridad): Promise<void> {
    this.eventos.push(evento);
  }
  deTipo(tipo: string): EventoSeguridad[] {
    return this.eventos.filter((e) => e.tipo === tipo);
  }
}

export class UsuarioRepositorioMemoria implements UsuarioRepositorio {
  readonly usuarios = new Map<string, Usuario>();

  async guardar(usuario: Usuario): Promise<void> {
    if ([...this.usuarios.values()].some((u) => u.correo === usuario.correo)) {
      throw new CorreoYaRegistrado();
    }
    this.usuarios.set(usuario.id, usuario);
  }
  async actualizar(usuario: Usuario): Promise<void> {
    this.usuarios.set(usuario.id, usuario);
  }
  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.usuarios.get(id) ?? null;
  }
  async buscarPorCorreo(correo: string): Promise<Usuario | null> {
    return [...this.usuarios.values()].find((u) => u.correo === correo) ?? null;
  }
  async existeAdministrador(): Promise<boolean> {
    return [...this.usuarios.values()].some((u) => u.rol === 'ADMINISTRADOR');
  }
  async cambiarRol(usuarioId: string, rolNuevo: Rol, ahora: Date) {
    const usuario = this.usuarios.get(usuarioId);
    if (!usuario) throw new UsuarioNoEncontrado();
    const administradores = [...this.usuarios.values()].filter((u) => u.rol === Rol.ADMINISTRADOR);
    const rolAnterior = usuario.rol;
    if (
      rolAnterior === Rol.ADMINISTRADOR &&
      rolNuevo !== Rol.ADMINISTRADOR &&
      administradores.length <= 1
    ) {
      throw new UltimoAdministrador();
    }
    usuario.cambiarRol(rolNuevo, ahora);
    return { rolAnterior, rolNuevo };
  }
}

export class SesionRepositorioMemoria implements SesionRepositorio {
  readonly sesiones = new Map<string, Sesion>();

  async guardar(sesion: Sesion): Promise<void> {
    this.sesiones.set(sesion.huella, sesion);
  }
  async actualizar(sesion: Sesion): Promise<void> {
    this.sesiones.set(sesion.huella, sesion);
  }
  async buscarPorHuella(huella: string): Promise<Sesion | null> {
    return this.sesiones.get(huella) ?? null;
  }
}

export class IntentoAccesoRepositorioMemoria implements IntentoAccesoRepositorio {
  readonly intentos = new Map<string, IntentoAcceso>();

  async actualizar<T>(correo: string, operacion: (intento: IntentoAcceso) => T): Promise<T> {
    const intento = this.intentos.get(correo) ?? IntentoAcceso.nuevo(correo);
    const resultado = operacion(intento);
    this.intentos.set(correo, intento);
    return resultado;
  }
}
