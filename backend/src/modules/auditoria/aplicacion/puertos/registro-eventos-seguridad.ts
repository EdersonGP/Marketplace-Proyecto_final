/** Evento genérico: el módulo que lo emite define sus tipos; auditoría no los interpreta. */
export interface EventoSeguridad {
  tipo: string;
  /** Nulo cuando no existe usuario responsable (por ejemplo, correo no registrado). */
  usuarioId?: string | null;
  ocurridoEn: Date;
  /** Sin contraseñas ni identificadores de sesión completos (FR-012). */
  detalle?: Record<string, unknown>;
}

export interface RegistroEventosSeguridad {
  registrar(evento: EventoSeguridad): Promise<void>;
}

export const REGISTRO_EVENTOS_SEGURIDAD = Symbol('RegistroEventosSeguridad');
