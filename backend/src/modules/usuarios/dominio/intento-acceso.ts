export interface ReglasBloqueo {
  intentosMaximos: number;
  bloqueoMinutos: number;
}

export interface DatosIntentoAcceso {
  correo: string;
  fallosConsecutivos: number;
  bloqueadoHasta: Date | null;
}

/**
 * Conteo de fallos consecutivos por correo normalizado (FR-003c).
 * Se lleva también para correos sin usuario, para que el comportamiento sea indistinguible.
 */
export class IntentoAcceso {
  private constructor(private datos: DatosIntentoAcceso) {}

  static nuevo(correo: string): IntentoAcceso {
    return new IntentoAcceso({ correo, fallosConsecutivos: 0, bloqueadoHasta: null });
  }

  static reconstruir(datos: DatosIntentoAcceso): IntentoAcceso {
    return new IntentoAcceso({ ...datos });
  }

  estaBloqueado(ahora: Date): boolean {
    return this.datos.bloqueadoHasta !== null && ahora < this.datos.bloqueadoHasta;
  }

  /** Devuelve true si este fallo provoca un bloqueo nuevo. Los fallos durante un bloqueo no lo extienden. */
  registrarFallo(ahora: Date, reglas: ReglasBloqueo): boolean {
    if (this.estaBloqueado(ahora)) return false;
    // Un bloqueo vencido reinicia el conteo.
    const previos = this.datos.bloqueadoHasta !== null ? 0 : this.datos.fallosConsecutivos;
    const fallos = previos + 1;
    if (fallos >= reglas.intentosMaximos) {
      this.datos = {
        ...this.datos,
        fallosConsecutivos: fallos,
        bloqueadoHasta: new Date(ahora.getTime() + reglas.bloqueoMinutos * 60_000),
      };
      return true;
    }
    this.datos = { ...this.datos, fallosConsecutivos: fallos, bloqueadoHasta: null };
    return false;
  }

  registrarAcierto(): void {
    this.datos = { ...this.datos, fallosConsecutivos: 0, bloqueadoHasta: null };
  }

  get correo(): string {
    return this.datos.correo;
  }
  get fallosConsecutivos(): number {
    return this.datos.fallosConsecutivos;
  }
  get bloqueadoHasta(): Date | null {
    return this.datos.bloqueadoHasta;
  }
}
