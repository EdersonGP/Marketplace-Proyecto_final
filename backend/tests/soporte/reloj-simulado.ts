import { Reloj } from '../../src/modules/usuarios/aplicacion/puertos/reloj';

/** Reloj controlable para simular el paso del tiempo (vencimiento de sesión, bloqueo temporal). */
export class RelojSimulado implements Reloj {
  constructor(private instante: Date = new Date('2026-01-01T12:00:00.000Z')) {}

  ahora(): Date {
    return new Date(this.instante);
  }

  avanzarMinutos(minutos: number): void {
    this.instante = new Date(this.instante.getTime() + minutos * 60_000);
  }

  avanzarSegundos(segundos: number): void {
    this.instante = new Date(this.instante.getTime() + segundos * 1000);
  }
}
