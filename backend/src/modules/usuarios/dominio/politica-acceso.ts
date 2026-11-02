import { Actor } from './actor';
import { MotivoRechazo } from './eventos-seguridad';
import { Rol } from './rol';

export enum Operacion {
  CERRAR_SESION = 'CERRAR_SESION',
  CONSULTAR_PERFIL = 'CONSULTAR_PERFIL',
  MODIFICAR_PERFIL = 'MODIFICAR_PERFIL',
  CAMBIAR_ROL = 'CAMBIAR_ROL',
}

/** Recurso sobre el que se opera: a quién pertenece y, si aplica, de qué negocio es. */
export interface Recurso {
  /** Usuario propietario (la sesión o el perfil) o, en CAMBIAR_ROL, el usuario afectado. */
  usuarioId?: string;
  negocioId?: string;
}

export type Decision = { permitido: true } | { permitido: false; motivo: MotivoRechazo };

const PERMITIDO: Decision = { permitido: true };
const rechazo = (motivo: MotivoRechazo): Decision => ({ permitido: false, motivo });

/**
 * Decide si un actor puede ejecutar una operación sobre un recurso (FR-008 a FR-010).
 * Cada caso de uso no público debe consultarla; las guardias HTTP son solo una primera barrera.
 */
export class PoliticaAcceso {
  static permitir(
    actor: Actor | null | undefined,
    operacion: Operacion,
    recurso: Recurso = {},
  ): Decision {
    if (!actor) return rechazo(MotivoRechazo.SIN_SESION);

    // Un Negocio/Vendedor solo accede a recursos de su propio negocio (FR-010).
    if (
      recurso.negocioId !== undefined &&
      actor.rol === Rol.NEGOCIO_VENDEDOR &&
      actor.negocioId !== recurso.negocioId
    ) {
      return rechazo(MotivoRechazo.PERTENENCIA);
    }

    switch (operacion) {
      case Operacion.CERRAR_SESION:
      case Operacion.CONSULTAR_PERFIL:
      case Operacion.MODIFICAR_PERFIL:
        // Cualquier rol autenticado, pero solo sobre lo propio.
        return recurso.usuarioId !== undefined && recurso.usuarioId === actor.usuarioId
          ? PERMITIDO
          : rechazo(MotivoRechazo.PERTENENCIA);

      case Operacion.CAMBIAR_ROL:
        if (actor.rol !== Rol.ADMINISTRADOR) return rechazo(MotivoRechazo.ROL);
        // Un Administrador no cambia su propio rol (FR-014b).
        if (recurso.usuarioId === actor.usuarioId) return rechazo(MotivoRechazo.ROL);
        return PERMITIDO;

      default:
        return rechazo(MotivoRechazo.ROL);
    }
  }
}
