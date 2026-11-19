export interface Reloj {
  ahora(): Date;
}

export const RELOJ = Symbol('RelojProductos');
