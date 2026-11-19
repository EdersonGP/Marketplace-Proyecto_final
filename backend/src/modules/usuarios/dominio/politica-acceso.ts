import { Actor } from './actor';
import { MotivoRechazo } from './eventos-seguridad';
import { Rol } from './rol';

export enum Operacion {
  CERRAR_SESION = 'CERRAR_SESION',
  CONSULTAR_PERFIL = 'CONSULTAR_PERFIL',
  MODIFICAR_PERFIL = 'MODIFICAR_PERFIL',
  CAMBIAR_ROL = 'CAMBIAR_ROL',
  REGISTRAR_NEGOCIO = 'REGISTRAR_NEGOCIO',
  ACTUALIZAR_NEGOCIO = 'ACTUALIZAR_NEGOCIO',
  CAMBIAR_ESTADO_NEGOCIO = 'CAMBIAR_ESTADO_NEGOCIO',
  CONSULTAR_NEGOCIO = 'CONSULTAR_NEGOCIO',
  REGISTRAR_PRODUCTO = 'REGISTRAR_PRODUCTO',
  ACTUALIZAR_PRODUCTO = 'ACTUALIZAR_PRODUCTO',
  CAMBIAR_ESTADO_PRODUCTO = 'CAMBIAR_ESTADO_PRODUCTO',
  CAMBIAR_PUBLICACION_PRODUCTO = 'CAMBIAR_PUBLICACION_PRODUCTO',
  CONSULTAR_PRODUCTO = 'CONSULTAR_PRODUCTO',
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

    // Un Negocio/Vendedor solo accede a recursos de su propio negocio (FR-010). La consulta de la
    // información pública de un negocio es la única excepción: es de solo lectura y abierta a
    // cualquier usuario autenticado (funcionalidad 002, FR-010).
    if (
      operacion !== Operacion.CONSULTAR_NEGOCIO &&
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

      case Operacion.REGISTRAR_NEGOCIO:
        return actor.rol === Rol.NEGOCIO_VENDEDOR ? PERMITIDO : rechazo(MotivoRechazo.ROL);

      case Operacion.ACTUALIZAR_NEGOCIO:
      case Operacion.CAMBIAR_ESTADO_NEGOCIO:
        if (actor.rol !== Rol.NEGOCIO_VENDEDOR) return rechazo(MotivoRechazo.ROL);
        // Solo el responsable gestiona su negocio (RNF-13); un negocio ajeno, inexistente o un
        // actor sin negocio propio se rechazan por igual.
        return recurso.negocioId !== undefined && recurso.negocioId === actor.negocioId
          ? PERMITIDO
          : rechazo(MotivoRechazo.PERTENENCIA);

      case Operacion.CONSULTAR_NEGOCIO:
        return PERMITIDO;

      case Operacion.REGISTRAR_PRODUCTO:
        if (actor.rol !== Rol.NEGOCIO_VENDEDOR) return rechazo(MotivoRechazo.ROL);
        // El producto se registra en el negocio del actor (A-10): sin negocio propio no hay dónde.
        return actor.negocioId !== undefined ? PERMITIDO : rechazo(MotivoRechazo.PERTENENCIA);

      case Operacion.ACTUALIZAR_PRODUCTO:
      case Operacion.CAMBIAR_ESTADO_PRODUCTO:
      case Operacion.CAMBIAR_PUBLICACION_PRODUCTO:
      case Operacion.CONSULTAR_PRODUCTO:
        if (actor.rol !== Rol.NEGOCIO_VENDEDOR) return rechazo(MotivoRechazo.ROL);
        // Solo el responsable gestiona los productos de su negocio (RNF-13). El recurso indica el
        // negocio del producto; un producto ajeno, inexistente (sin negocio) o un actor sin negocio
        // propio se rechazan por igual (A-9).
        return recurso.negocioId !== undefined && recurso.negocioId === actor.negocioId
          ? PERMITIDO
          : rechazo(MotivoRechazo.PERTENENCIA);

      default:
        return rechazo(MotivoRechazo.ROL);
    }
  }
}
