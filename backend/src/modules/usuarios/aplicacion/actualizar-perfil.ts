import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor } from '../dominio/actor';
import { UsuarioNoEncontrado } from '../dominio/errores';
import { TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Operacion } from '../dominio/politica-acceso';
import { PerfilUsuario, aPerfil, exigirPermiso } from './perfil';
import { Reloj } from './puertos/reloj';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

export interface CambiosPerfil {
  nombreCompleto?: string | null;
  telefono?: string | null;
}

/**
 * HU-03 · RF-03 · FR-005, FR-006. Solo se modifica el perfil propio, y solo nombre y teléfono:
 * el correo y el rol no son editables aquí aunque lleguen otros campos.
 */
export class ActualizarPerfil {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    actor: Actor | undefined;
    usuarioId: string;
    cambios: CambiosPerfil;
  }): Promise<PerfilUsuario> {
    const ahora = this.reloj.ahora();
    await exigirPermiso(
      entrada.actor,
      Operacion.MODIFICAR_PERFIL,
      entrada.usuarioId,
      ahora,
      this.auditoria,
    );

    const usuario = await this.usuarios.buscarPorId(entrada.usuarioId);
    if (!usuario) throw new UsuarioNoEncontrado();

    const { nombreCompleto, telefono } = entrada.cambios;
    const campos = [
      ...(nombreCompleto !== undefined ? ['nombreCompleto'] : []),
      ...(telefono !== undefined ? ['telefono'] : []),
    ];
    if (campos.length === 0) return aPerfil(usuario);

    // Lanza DatosInvalidos sin modificar el usuario si algún dato no es válido.
    usuario.actualizarPerfil({ nombreCompleto, telefono }, ahora);
    await this.usuarios.actualizar(usuario);
    await this.auditoria.registrar({
      tipo: TipoEventoSeguridad.PERFIL_ACTUALIZADO,
      usuarioId: usuario.id,
      ocurridoEn: ahora,
      detalle: { campos },
    });
    return aPerfil(usuario);
  }
}
