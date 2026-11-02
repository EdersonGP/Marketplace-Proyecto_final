import { IntentoAcceso } from '../../../../src/modules/usuarios/dominio/intento-acceso';
import { RelojSimulado } from '../../../soporte/reloj-simulado';

const REGLAS = { intentosMaximos: 5, bloqueoMinutos: 15 };

describe('IntentoAcceso (FR-003c)', () => {
  const fallar = (intento: IntentoAcceso, reloj: RelojSimulado, veces: number) => {
    let bloqueo = false;
    for (let i = 0; i < veces; i++) bloqueo = intento.registrarFallo(reloj.ahora(), REGLAS);
    return bloqueo;
  };

  it('no bloquea con 4 fallos consecutivos', () => {
    const reloj = new RelojSimulado();
    const intento = IntentoAcceso.nuevo('ana@ejemplo.com');

    expect(fallar(intento, reloj, 4)).toBe(false);
    expect(intento.estaBloqueado(reloj.ahora())).toBe(false);
  });

  it('el quinto fallo consecutivo bloquea durante 15 minutos', () => {
    const reloj = new RelojSimulado();
    const intento = IntentoAcceso.nuevo('ana@ejemplo.com');

    expect(fallar(intento, reloj, 5)).toBe(true);
    expect(intento.estaBloqueado(reloj.ahora())).toBe(true);

    reloj.avanzarSegundos(14 * 60 + 59);
    expect(intento.estaBloqueado(reloj.ahora())).toBe(true);

    reloj.avanzarSegundos(1);
    expect(intento.estaBloqueado(reloj.ahora())).toBe(false);
  });

  it('un acierto reinicia el contador', () => {
    const reloj = new RelojSimulado();
    const intento = IntentoAcceso.nuevo('ana@ejemplo.com');

    fallar(intento, reloj, 4);
    intento.registrarAcierto();

    expect(fallar(intento, reloj, 4)).toBe(false);
    expect(intento.fallosConsecutivos).toBe(4);
  });

  it('los fallos durante el bloqueo no lo extienden', () => {
    const reloj = new RelojSimulado();
    const intento = IntentoAcceso.nuevo('ana@ejemplo.com');
    fallar(intento, reloj, 5);
    const finOriginal = intento.bloqueadoHasta;

    reloj.avanzarMinutos(5);
    expect(intento.registrarFallo(reloj.ahora(), REGLAS)).toBe(false);

    expect(intento.bloqueadoHasta).toEqual(finOriginal);
  });

  it('al vencer el bloqueo, el conteo vuelve a empezar desde cero', () => {
    const reloj = new RelojSimulado();
    const intento = IntentoAcceso.nuevo('ana@ejemplo.com');
    fallar(intento, reloj, 5);

    reloj.avanzarMinutos(15);
    expect(fallar(intento, reloj, 4)).toBe(false);
    expect(intento.estaBloqueado(reloj.ahora())).toBe(false);
    expect(intento.registrarFallo(reloj.ahora(), REGLAS)).toBe(true);
  });

  it('funciona igual para un correo que no corresponde a ningún usuario', () => {
    const reloj = new RelojSimulado();
    const intento = IntentoAcceso.nuevo('nadie@ejemplo.com');

    expect(fallar(intento, reloj, 5)).toBe(true);
    expect(intento.estaBloqueado(reloj.ahora())).toBe(true);
  });
});
