import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor } from '../dominio/actor';
import { AccesoDenegado, SesionInvalida } from '../dominio/errores';
import { MotivoRechazo, TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Operacion, PoliticaAcceso } from '../dominio/politica-acceso';
import { Rol } from '../dominio/rol';
import { Usuario } from '../dominio/usuario';

/** Vista del perfil: nunca incluye credenciales (FR-012). */
export interface PerfilUsuario {
  id: string;
  correo: string;
  nombreCompleto: string;
  telefono: string | null;
  rol: Rol;
}

export function aPerfil(usuario: Usuario): PerfilUsuario {
  return {
    id: usuario.id,
    correo: usuario.correo,
    nombreCompleto: usuario.nombreCompleto,
    telefono: usuario.telefono,
    rol: usuario.rol,
  };
}

/**
 * Consulta la política de acceso; si rechaza, registra ACCESO_RECHAZADO y lanza el error que
 * corresponde (401 sin sesión, 403 en los demás casos). Comparten esta regla los casos de perfil.
 */
export async function exigirPermiso(
  actor: Actor | undefined,
  operacion: Operacion,
  usuarioId: string,
  ocurridoEn: Date,
  auditoria: RegistroEventosSeguridad,
): Promise<void> {
  const decision = PoliticaAcceso.permitir(actor, operacion, { usuarioId });
  if (decision.permitido) return;

  await auditoria.registrar({
    tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
    usuarioId: actor?.usuarioId ?? null,
    ocurridoEn,
    detalle: { operacion, motivo: decision.motivo },
  });
  throw decision.motivo === MotivoRechazo.SIN_SESION
    ? new SesionInvalida()
    : new AccesoDenegado(decision.motivo);
}
