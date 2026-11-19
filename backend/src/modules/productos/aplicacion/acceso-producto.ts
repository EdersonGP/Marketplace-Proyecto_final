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
import { Producto } from '../dominio/producto';
import { NegocioDelActor } from './puertos/negocio-del-actor';
import { ProductoRepositorio } from './puertos/producto-repositorio';

/**
 * Completa el actor con el negocio del que es responsable. El dato se lee en cada solicitud, igual
 * que el rol, y su dueño es el módulo Negocios (research.md §1).
 */
export async function actorConNegocio(
  actor: Actor | undefined,
  negocios: NegocioDelActor,
): Promise<Actor | undefined> {
  if (!actor) return actor;
  const negocioId = await negocios.obtenerNegocioId(actor.usuarioId);
  return negocioId ? { ...actor, negocioId } : actor;
}

/** Busca el producto; un identificador con formato inválido se trata como inexistente (A-9). */
export async function buscarProducto(
  productos: ProductoRepositorio,
  id: string,
): Promise<Producto | null> {
  return Producto.esIdValido(id) ? productos.buscarPorId(id) : null;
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
