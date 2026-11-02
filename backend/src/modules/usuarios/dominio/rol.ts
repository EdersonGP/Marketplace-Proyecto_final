export enum Rol {
  CLIENTE = 'CLIENTE',
  NEGOCIO_VENDEDOR = 'NEGOCIO_VENDEDOR',
  REPARTIDOR = 'REPARTIDOR',
  ADMINISTRADOR = 'ADMINISTRADOR',
}

export const ROLES: readonly Rol[] = Object.values(Rol);

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === 'string' && (ROLES as readonly string[]).includes(valor);
}
