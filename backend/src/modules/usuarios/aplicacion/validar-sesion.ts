import { Actor } from '../dominio/actor';
import { SesionInvalida } from '../dominio/errores';
import { EstadoSesion, huellaDeIdentificador } from '../dominio/sesion';
import { ParametrosSeguridad } from './parametros-seguridad';
import { Reloj } from './puertos/reloj';
import { SesionRepositorio } from './puertos/sesion-repositorio';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

/**
 * HU-02 · FR-003b, FR-004, FR-007. Verifica la sesión, renueva la inactividad y devuelve el actor
 * leyendo el rol vigente del usuario en cada solicitud (un cambio de rol rige de inmediato).
 */
export class ValidarSesion {
  constructor(
    private readonly sesiones: SesionRepositorio,
    private readonly usuarios: UsuarioRepositorio,
    private readonly reloj: Reloj,
    private readonly parametros: ParametrosSeguridad,
  ) {}

  async ejecutar(identificador: string | undefined): Promise<Actor> {
    if (!identificador) throw new SesionInvalida();

    const sesion = await this.sesiones.buscarPorHuella(huellaDeIdentificador(identificador));
    if (!sesion) throw new SesionInvalida();

    const ahora = this.reloj.ahora();
    if (sesion.estado(ahora, this.parametros.inactividadMinutos) !== EstadoSesion.ACTIVA) {
      throw new SesionInvalida();
    }

    const usuario = await this.usuarios.buscarPorId(sesion.usuarioId);
    if (!usuario) throw new SesionInvalida();

    sesion.renovar(ahora, this.parametros.inactividadMinutos);
    await this.sesiones.actualizar(sesion);

    return { usuarioId: usuario.id, rol: usuario.rol };
  }
}
