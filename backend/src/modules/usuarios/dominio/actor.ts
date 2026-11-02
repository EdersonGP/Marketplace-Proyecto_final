import { Rol } from './rol';

/** Resultado de validar una sesión: quién actúa y con qué rol vigente. */
export interface Actor {
  usuarioId: string;
  rol: Rol;
  /** Solo lo usan los módulos que gestionan negocios; sirve para la regla de pertenencia (FR-010). */
  negocioId?: string;
}
