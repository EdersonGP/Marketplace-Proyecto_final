import { createHash, randomBytes } from 'node:crypto';

export enum EstadoSesion {
  ACTIVA = 'ACTIVA',
  CERRADA = 'CERRADA',
  VENCIDA = 'VENCIDA',
}

/** Identificador opaco, aleatorio y de alta entropía (32 bytes) que viaja en la cookie. */
export function generarIdentificadorSesion(): string {
  return randomBytes(32).toString('base64url');
}

/** Solo se guarda la huella del identificador; el identificador completo nunca se persiste. */
export function huellaDeIdentificador(identificador: string): string {
  return createHash('sha256').update(identificador).digest('hex');
}

export interface DatosSesion {
  huella: string;
  usuarioId: string;
  creadaEn: Date;
  ultimaActividadEn: Date;
  cerradaEn: Date | null;
}

export class Sesion {
  private constructor(private datos: DatosSesion) {}

  static iniciar(entrada: { huella: string; usuarioId: string; ahora: Date }): Sesion {
    return new Sesion({
      huella: entrada.huella,
      usuarioId: entrada.usuarioId,
      creadaEn: entrada.ahora,
      ultimaActividadEn: entrada.ahora,
      cerradaEn: null,
    });
  }

  static reconstruir(datos: DatosSesion): Sesion {
    return new Sesion({ ...datos });
  }

  /** ACTIVA → CERRADA (cierre voluntario) o VENCIDA (más de N minutos sin actividad). */
  estado(ahora: Date, inactividadMinutos: number): EstadoSesion {
    if (this.datos.cerradaEn) return EstadoSesion.CERRADA;
    const inactividadMs = ahora.getTime() - this.datos.ultimaActividadEn.getTime();
    return inactividadMs > inactividadMinutos * 60_000 ? EstadoSesion.VENCIDA : EstadoSesion.ACTIVA;
  }

  /** Registra actividad. Una sesión cerrada o vencida no se reactiva. */
  renovar(ahora: Date, inactividadMinutos: number): boolean {
    if (this.estado(ahora, inactividadMinutos) !== EstadoSesion.ACTIVA) return false;
    this.datos = { ...this.datos, ultimaActividadEn: ahora };
    return true;
  }

  cerrar(ahora: Date): void {
    if (!this.datos.cerradaEn) this.datos = { ...this.datos, cerradaEn: ahora };
  }

  get huella(): string {
    return this.datos.huella;
  }
  get usuarioId(): string {
    return this.datos.usuarioId;
  }
  get creadaEn(): Date {
    return this.datos.creadaEn;
  }
  get ultimaActividadEn(): Date {
    return this.datos.ultimaActividadEn;
  }
  get cerradaEn(): Date | null {
    return this.datos.cerradaEn;
  }
}
