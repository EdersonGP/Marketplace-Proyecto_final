import { RegistroEventosSeguridad } from '../../auditoria';
import { Actor } from '../dominio/actor';
import { UsuarioNoEncontrado } from '../dominio/errores';
import { Operacion } from '../dominio/politica-acceso';
import { PerfilUsuario, aPerfil, exigirPermiso } from './perfil';
import { Reloj } from './puertos/reloj';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

/** HU-03 · RF-03 · FR-005, FR-006. Solo se consulta el perfil propio; la política decide. */
export class ObtenerPerfil {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: { actor: Actor | undefined; usuarioId: string }): Promise<PerfilUsuario> {
    await exigirPermiso(
      entrada.actor,
      Operacion.CONSULTAR_PERFIL,
      entrada.usuarioId,
      this.reloj.ahora(),
      this.auditoria,
    );

    const usuario = await this.usuarios.buscarPorId(entrada.usuarioId);
    if (!usuario) throw new UsuarioNoEncontrado();
    return aPerfil(usuario);
  }
}
