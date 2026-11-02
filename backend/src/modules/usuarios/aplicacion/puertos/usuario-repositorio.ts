import { Rol } from '../../dominio/rol';
import { Usuario } from '../../dominio/usuario';

export interface RolCambiado {
  rolAnterior: Rol;
  rolNuevo: Rol;
}

export interface UsuarioRepositorio {
  /** Lanza CorreoYaRegistrado si el correo ya existe (restricción de unicidad). */
  guardar(usuario: Usuario): Promise<void>;
  actualizar(usuario: Usuario): Promise<void>;
  buscarPorId(id: string): Promise<Usuario | null>;
  buscarPorCorreo(correo: string): Promise<Usuario | null>;
  existeAdministrador(): Promise<boolean>;
  /**
   * Cambia el rol de forma transaccional: bloquea las filas de Administradores y verifica que
   * quede al menos uno (FR-014b). Lanza UsuarioNoEncontrado o UltimoAdministrador.
   */
  cambiarRol(usuarioId: string, rolNuevo: Rol, ahora: Date): Promise<RolCambiado>;
}

export const USUARIO_REPOSITORIO = Symbol('UsuarioRepositorio');
