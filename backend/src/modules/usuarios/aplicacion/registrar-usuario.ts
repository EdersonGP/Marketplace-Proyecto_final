import { RegistroEventosSeguridad } from '../../auditoria';
import { TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Rol } from '../dominio/rol';
import { Usuario } from '../dominio/usuario';
import { HashCredenciales } from './puertos/hash-credenciales';
import { Reloj } from './puertos/reloj';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

export interface EntradaRegistro {
  correo: unknown;
  contrasena: unknown;
  nombreCompleto: unknown;
  telefono?: unknown;
}

export interface UsuarioRegistrado {
  id: string;
  correo: string;
  nombreCompleto: string;
  rol: Rol;
}

/** HU-01 · RF-01 · FR-001, FR-002, FR-014. El registro público siempre produce un Cliente. */
export class RegistrarUsuario {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly hash: HashCredenciales,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: EntradaRegistro): Promise<UsuarioRegistrado> {
    // Si la contraseña es inválida no se hashea; Usuario.registrar informa todos los campos erróneos.
    const credencial =
      Usuario.validarContrasena(entrada.contrasena) === null
        ? await this.hash.hashear(entrada.contrasena as string)
        : '';
    const ahora = this.reloj.ahora();

    const usuario = Usuario.registrar({
      correo: entrada.correo,
      contrasena: entrada.contrasena,
      nombreCompleto: entrada.nombreCompleto,
      telefono: entrada.telefono,
      credencial,
      ahora,
      rol: Rol.CLIENTE,
    });

    await this.usuarios.guardar(usuario);
    await this.auditoria.registrar({
      tipo: TipoEventoSeguridad.USUARIO_REGISTRADO,
      usuarioId: usuario.id,
      ocurridoEn: ahora,
      detalle: { rol: usuario.rol },
    });

    return {
      id: usuario.id,
      correo: usuario.correo,
      nombreCompleto: usuario.nombreCompleto,
      rol: usuario.rol,
    };
  }
}
