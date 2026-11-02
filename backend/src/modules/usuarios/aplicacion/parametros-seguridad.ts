/** Parámetros de sesión y bloqueo que llegan desde la configuración (FR-003b, FR-003c). */
export interface ParametrosSeguridad {
  inactividadMinutos: number;
  intentosMaximos: number;
  bloqueoMinutos: number;
}

export const PARAMETROS_SEGURIDAD = Symbol('ParametrosSeguridad');
