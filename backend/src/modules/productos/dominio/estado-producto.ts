export enum EstadoProducto {
  ACTIVO = 'ACTIVO',
  DESACTIVADO = 'DESACTIVADO',
}

export function esEstadoProducto(valor: unknown): valor is EstadoProducto {
  return typeof valor === 'string' && (Object.values(EstadoProducto) as string[]).includes(valor);
}
