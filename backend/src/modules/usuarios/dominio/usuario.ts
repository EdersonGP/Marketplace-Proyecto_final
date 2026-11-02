import { randomUUID } from 'node:crypto';
import { DatosInvalidos } from './errores';
import { Rol, esRol } from './rol';

export const CONTRASENA_MIN = 8;
export const CONTRASENA_MAX = 128;
const NOMBRE_MAX = 120;
const CORREO_MAX = 254;
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMATO_TELEFONO = /^[+]?[\d\s()-]{6,20}$/;

export interface DatosUsuario {
  id: string;
  correo: string;
  credencial: string;
  nombreCompleto: string;
  telefono: string | null;
  rol: Rol;
  creadoEn: Date;
  actualizadoEn: Date;
}

export class Usuario {
  private constructor(private datos: DatosUsuario) {}

  static esIdValido(id: unknown): id is string {
    return typeof id === 'string' && FORMATO_UUID.test(id);
  }

  static normalizarCorreo(correo: string): string {
    return correo.trim().toLowerCase();
  }

  /** La contraseña se valida antes de hashearla; el dominio solo guarda el hash. */
  static validarContrasena(contrasena: unknown): string | null {
    if (typeof contrasena !== 'string') return 'La contraseña es obligatoria.';
    if (contrasena.length < CONTRASENA_MIN || contrasena.length > CONTRASENA_MAX) {
      return `La contraseña debe tener entre ${CONTRASENA_MIN} y ${CONTRASENA_MAX} caracteres.`;
    }
    return null;
  }

  /** Registro público: el rol inicial es CLIENTE salvo que se indique otro (solo el primer Administrador). */
  static registrar(entrada: {
    correo: unknown;
    contrasena: unknown;
    nombreCompleto: unknown;
    telefono?: unknown;
    credencial: string;
    ahora: Date;
    id?: string;
    rol?: Rol;
  }): Usuario {
    const errores: Record<string, string> = {};
    const correo = Usuario.validarCorreo(entrada.correo, errores);
    const contrasenaError = Usuario.validarContrasena(entrada.contrasena);
    if (contrasenaError) errores.contrasena = contrasenaError;
    const nombreCompleto = Usuario.validarNombre(entrada.nombreCompleto, errores);
    const telefono = Usuario.validarTelefono(entrada.telefono, errores);
    if (entrada.rol !== undefined && !esRol(entrada.rol)) errores.rol = 'El rol no es válido.';
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);

    return new Usuario({
      id: entrada.id ?? randomUUID(),
      correo,
      credencial: entrada.credencial,
      nombreCompleto,
      telefono,
      rol: entrada.rol ?? Rol.CLIENTE,
      creadoEn: entrada.ahora,
      actualizadoEn: entrada.ahora,
    });
  }

  static reconstruir(datos: DatosUsuario): Usuario {
    return new Usuario({ ...datos });
  }

  /** Actualiza solo nombre y teléfono; si algún dato es inválido no cambia nada. */
  actualizarPerfil(cambios: { nombreCompleto?: unknown; telefono?: unknown }, ahora: Date): void {
    const errores: Record<string, string> = {};
    const nombreCompleto =
      cambios.nombreCompleto !== undefined
        ? Usuario.validarNombre(cambios.nombreCompleto, errores)
        : this.datos.nombreCompleto;
    const telefono =
      cambios.telefono !== undefined
        ? Usuario.validarTelefono(cambios.telefono, errores)
        : this.datos.telefono;
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);
    this.datos = { ...this.datos, nombreCompleto, telefono, actualizadoEn: ahora };
  }

  cambiarRol(rol: Rol, ahora: Date): void {
    if (!esRol(rol)) throw new DatosInvalidos({ rol: 'El rol no es válido.' });
    this.datos = { ...this.datos, rol, actualizadoEn: ahora };
  }

  get id(): string {
    return this.datos.id;
  }
  get correo(): string {
    return this.datos.correo;
  }
  get credencial(): string {
    return this.datos.credencial;
  }
  get nombreCompleto(): string {
    return this.datos.nombreCompleto;
  }
  get telefono(): string | null {
    return this.datos.telefono;
  }
  get rol(): Rol {
    return this.datos.rol;
  }
  get creadoEn(): Date {
    return this.datos.creadoEn;
  }
  get actualizadoEn(): Date {
    return this.datos.actualizadoEn;
  }

  private static validarCorreo(valor: unknown, errores: Record<string, string>): string {
    if (typeof valor !== 'string' || valor.trim() === '') {
      errores.correo = 'El correo es obligatorio.';
      return '';
    }
    const correo = Usuario.normalizarCorreo(valor);
    if (correo.length > CORREO_MAX || !FORMATO_CORREO.test(correo)) {
      errores.correo = 'El correo no tiene un formato válido.';
    }
    return correo;
  }

  private static validarNombre(valor: unknown, errores: Record<string, string>): string {
    if (typeof valor !== 'string' || valor.trim() === '') {
      errores.nombreCompleto = 'El nombre es obligatorio.';
      return '';
    }
    const nombre = valor.trim();
    if (nombre.length > NOMBRE_MAX) {
      errores.nombreCompleto = `El nombre no puede superar ${NOMBRE_MAX} caracteres.`;
    }
    return nombre;
  }

  private static validarTelefono(valor: unknown, errores: Record<string, string>): string | null {
    if (valor === undefined || valor === null || valor === '') return null;
    if (typeof valor !== 'string' || !FORMATO_TELEFONO.test(valor.trim())) {
      errores.telefono = 'El teléfono no tiene un formato válido.';
      return null;
    }
    return valor.trim();
  }
}
