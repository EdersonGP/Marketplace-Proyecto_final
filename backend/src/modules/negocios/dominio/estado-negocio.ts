export enum EstadoNegocio {
  ACTIVO = 'ACTIVO',
  DESACTIVADO = 'DESACTIVADO',
}

export function esEstadoNegocio(valor: unknown): valor is EstadoNegocio {
  return typeof valor === 'string' && (Object.values(EstadoNegocio) as string[]).includes(valor);
}
