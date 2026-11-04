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

export class UsuarioYaTieneNegocio extends ErrorDeDominio {
  constructor() {
    super('El usuario ya tiene un negocio registrado.');
  }
}

export class NegocioNoEncontrado extends ErrorDeDominio {
  constructor() {
    super('El negocio no existe.');
  }
}

export class SesionInvalida extends ErrorDeDominio {
  constructor() {
    super('Se requiere una sesión válida.');
  }
}

export class AccesoDenegado extends ErrorDeDominio {
  constructor(public readonly motivo: string) {
    super('No tiene permiso para realizar esta operación.');
  }
}
