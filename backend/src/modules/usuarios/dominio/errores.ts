import { MotivoRechazo } from './eventos-seguridad';

export class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

export class DatosInvalidos extends ErrorDeDominio {
  constructor(public readonly campos: Record<string, string>) {
    super('Hay datos obligatorios faltantes o inválidos.');
  }
}

export class CorreoYaRegistrado extends ErrorDeDominio {
  constructor() {
    super('El correo ya está registrado.');
  }
}

/** Credenciales incorrectas o acceso bloqueado: el mensaje es idéntico a propósito (FR-003c). */
export class CredencialesInvalidas extends ErrorDeDominio {
  constructor() {
    super('Correo o contraseña incorrectos, o acceso bloqueado temporalmente.');
  }
}

export class SesionInvalida extends ErrorDeDominio {
  constructor() {
    super('Se requiere una sesión válida.');
  }
}

export class AccesoDenegado extends ErrorDeDominio {
  constructor(public readonly motivo: MotivoRechazo) {
    super('No tiene permiso para realizar esta operación.');
  }
}

export class UsuarioNoEncontrado extends ErrorDeDominio {
  constructor() {
    super('El usuario no existe.');
  }
}

export class UltimoAdministrador extends ErrorDeDominio {
  constructor() {
    super('El cambio dejaría al sistema sin Administrador.');
  }
}

export class PrimerAdministradorYaExiste extends ErrorDeDominio {
  constructor() {
    super('Ya existe un Administrador; el primer Administrador solo se crea una vez.');
  }
}
