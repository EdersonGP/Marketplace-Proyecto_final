import { RegistroEventosSeguridad } from '../../auditoria';
import { PrimerAdministradorYaExiste } from '../dominio/errores';
import { TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Rol } from '../dominio/rol';
import { Usuario } from '../dominio/usuario';
import { HashCredenciales } from './puertos/hash-credenciales';
import { Reloj } from './puertos/reloj';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

/**
 * FR-015 · RF-96. Mecanismo controlado para el primer Administrador: solo lo invoca el script
 * de despliegue (nunca el registro público) y se rechaza si ya existe alguno.
 */
export class CrearPrimerAdministrador {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly hash: HashCredenciales,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
  ) {}

  async ejecutar(entrada: {
    correo: unknown;
    contrasena: unknown;
    nombreCompleto: unknown;
  }): Promise<{ id: string; correo: string }> {
    if (await this.usuarios.existeAdministrador()) throw new PrimerAdministradorYaExiste();

    const credencial =
      Usuario.validarContrasena(entrada.contrasena) === null
        ? await this.hash.hashear(entrada.contrasena as string)
        : '';
    const ahora = this.reloj.ahora();
    const usuario = Usuario.registrar({
      correo: entrada.correo,
      contrasena: entrada.contrasena,
      nombreCompleto: entrada.nombreCompleto,
      credencial,
      ahora,
      rol: Rol.ADMINISTRADOR,
    });

    await this.usuarios.guardar(usuario);
    await this.auditoria.registrar({
      tipo: TipoEventoSeguridad.USUARIO_REGISTRADO,
      usuarioId: usuario.id,
      ocurridoEn: ahora,
      detalle: { rol: usuario.rol, origen: 'SCRIPT_PRIMER_ADMINISTRADOR' },
    });
    return { id: usuario.id, correo: usuario.correo };
  }
}
