import {
  EstadoSesion,
  Sesion,
  generarIdentificadorSesion,
  huellaDeIdentificador,
} from '../../../../src/modules/usuarios/dominio/sesion';
import { RelojSimulado } from '../../../soporte/reloj-simulado';

const INACTIVIDAD = 30;

describe('Sesion (FR-003b)', () => {
  const nueva = (reloj: RelojSimulado) =>
    Sesion.iniciar({ huella: 'h1', usuarioId: 'u1', ahora: reloj.ahora() });

  it('nace ACTIVA', () => {
    const reloj = new RelojSimulado();
    expect(nueva(reloj).estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.ACTIVA);
  });

  it('sigue activa a los 30 minutos exactos y vence pasados los 30', () => {
    const reloj = new RelojSimulado();
    const sesion = nueva(reloj);

    reloj.avanzarMinutos(30);
    expect(sesion.estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.ACTIVA);

    reloj.avanzarSegundos(1);
    expect(sesion.estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.VENCIDA);
  });

  it('renovar la actividad extiende la vigencia más allá del periodo original', () => {
    const reloj = new RelojSimulado();
    const sesion = nueva(reloj);

    reloj.avanzarMinutos(20);
    expect(sesion.renovar(reloj.ahora(), INACTIVIDAD)).toBe(true);

    reloj.avanzarMinutos(25); // 45 min desde el inicio, 25 desde la última actividad
    expect(sesion.estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.ACTIVA);
  });

  it('una sesión vencida no se reactiva', () => {
    const reloj = new RelojSimulado();
    const sesion = nueva(reloj);

    reloj.avanzarMinutos(31);
    expect(sesion.renovar(reloj.ahora(), INACTIVIDAD)).toBe(false);

    reloj.avanzarMinutos(-20);
    expect(sesion.estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.ACTIVA);
    // la actividad no se registró, así que el instante original sigue siendo la referencia
    expect(sesion.ultimaActividadEn).toEqual(new Date('2026-01-01T12:00:00.000Z'));
  });

  it('cerrar la sesión la deja CERRADA y no se reactiva', () => {
    const reloj = new RelojSimulado();
    const sesion = nueva(reloj);

    sesion.cerrar(reloj.ahora());

    expect(sesion.estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.CERRADA);
    expect(sesion.cerradaEn).toEqual(reloj.ahora());
    expect(sesion.renovar(reloj.ahora(), INACTIVIDAD)).toBe(false);
    expect(sesion.estado(reloj.ahora(), INACTIVIDAD)).toBe(EstadoSesion.CERRADA);
  });
});

describe('identificador de sesión', () => {
  it('es aleatorio, de alta entropía y distinto en cada llamada', () => {
    const a = generarIdentificadorSesion();
    const b = generarIdentificadorSesion();

    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43); // 32 bytes en base64url
  });

  it('su huella es determinista y no revela el identificador', () => {
    const identificador = generarIdentificadorSesion();
    const huella = huellaDeIdentificador(identificador);

    expect(huellaDeIdentificador(identificador)).toBe(huella);
    expect(huella).not.toContain(identificador);
    expect(huella).toMatch(/^[0-9a-f]{64}$/);
  });
});
