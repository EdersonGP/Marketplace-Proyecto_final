import { Sesion } from '../../dominio/sesion';

export interface SesionRepositorio {
  guardar(sesion: Sesion): Promise<void>;
  actualizar(sesion: Sesion): Promise<void>;
  buscarPorHuella(huella: string): Promise<Sesion | null>;
}

export const SESION_REPOSITORIO = Symbol('SesionRepositorio');
