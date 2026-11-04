import { RegistroEventosSeguridad } from '../../auditoria';
import {
  Actor,
  MotivoRechazo,
  Operacion,
  PoliticaAcceso,
  Recurso,
  TipoEventoSeguridad,
} from '../../usuarios';
import { AccesoDenegado, SesionInvalida } from '../dominio/errores';
import { NegocioRepositorio } from './puertos/negocio-repositorio';

/**
 * Completa el actor con el negocio del que es responsable (un negocio por usuario). El dato se
 * lee en cada solicitud, igual que el rol, y es el módulo Negocios su único dueño.
 */
export async function actorConNegocio(
  actor: Actor | undefined,
  negocios: NegocioRepositorio,
): Promise<Actor | undefined> {
  if (!actor) return actor;
  const propio = await negocios.buscarPorResponsable(actor.usuarioId);
  return propio ? { ...actor, negocioId: propio.id } : actor;
}

/**
 * Consulta la política de acceso reutilizable (ADR-006). Si rechaza, registra ACCESO_RECHAZADO con
 * la operación y el motivo y lanza el error que corresponde: 401 sin sesión, 403 en los demás casos.
 */
export async function exigirPermiso(entrada: {
  actor: Actor | undefined;
  operacion: Operacion;
  recurso?: Recurso;
  ocurridoEn: Date;
  auditoria: RegistroEventosSeguridad;
}): Promise<void> {
  const decision = PoliticaAcceso.permitir(entrada.actor, entrada.operacion, entrada.recurso);
  if (decision.permitido) return;

  await entrada.auditoria.registrar({
    tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
    usuarioId: entrada.actor?.usuarioId ?? null,
    ocurridoEn: entrada.ocurridoEn,
    detalle: { operacion: entrada.operacion, motivo: decision.motivo },
  });
  throw decision.motivo === MotivoRechazo.SIN_SESION
    ? new SesionInvalida()
    : new AccesoDenegado(decision.motivo);
}
