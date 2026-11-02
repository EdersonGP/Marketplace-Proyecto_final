import { RegistroEventosSeguridad } from '../../auditoria';
import { CredencialesInvalidas } from '../dominio/errores';
import { MotivoRechazo, TipoEventoSeguridad } from '../dominio/eventos-seguridad';
import { Rol } from '../dominio/rol';
import { Sesion, generarIdentificadorSesion, huellaDeIdentificador } from '../dominio/sesion';
import { Usuario } from '../dominio/usuario';
import { ParametrosSeguridad } from './parametros-seguridad';
import { HashCredenciales } from './puertos/hash-credenciales';
import { IntentoAccesoRepositorio } from './puertos/intento-acceso-repositorio';
import { Reloj } from './puertos/reloj';
import { SesionRepositorio } from './puertos/sesion-repositorio';
import { UsuarioRepositorio } from './puertos/usuario-repositorio';

export interface EntradaInicioSesion {
  correo: string;
  contrasena: string;
}

export interface SesionIniciada {
  /** Valor para la cookie; es la única vez que existe completo en el servidor. */
  identificador: string;
  usuario: { id: string; correo: string; rol: Rol };
}

type ResultadoIntento = 'ACEPTADO' | 'BLOQUEADO' | 'FALLO' | 'FALLO_CON_BLOQUEO_NUEVO';

const OPERACION = 'INICIAR_SESION';

/**
 * HU-02 · RF-02 · FR-003, FR-003c. Fallo y bloqueo producen la misma respuesta, y los correos
 * registrados y no registrados son indistinguibles. El conteo de intentos se actualiza de forma
 * atómica por correo, de modo que el paralelismo no permite evadir el límite.
 */
export class IniciarSesion {
  private hashFalso?: Promise<string>;

  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly sesiones: SesionRepositorio,
    private readonly intentos: IntentoAccesoRepositorio,
    private readonly hash: HashCredenciales,
    private readonly reloj: Reloj,
    private readonly auditoria: RegistroEventosSeguridad,
    private readonly parametros: ParametrosSeguridad,
  ) {}

  async ejecutar(entrada: EntradaInicioSesion): Promise<SesionIniciada> {
    const correo = Usuario.normalizarCorreo(entrada.correo);
    const usuario = await this.usuarios.buscarPorCorreo(correo);

    // Siempre se verifica un hash, exista o no el usuario o esté bloqueado, para igualar tiempos.
    // Se hace fuera de la sección atómica para no mantener la fila bloqueada durante argon2.
    const hashAComparar = usuario ? usuario.credencial : await this.obtenerHashFalso();
    const credencialesCorrectas =
      (await this.hash.verificar(entrada.contrasena, hashAComparar)) && usuario !== null;

    const ahora = this.reloj.ahora();
    const resultado = await this.intentos.actualizar(correo, (intento): ResultadoIntento => {
      if (intento.estaBloqueado(ahora)) return 'BLOQUEADO';
      if (credencialesCorrectas) {
        intento.registrarAcierto();
        return 'ACEPTADO';
      }
      return intento.registrarFallo(ahora, this.parametros) ? 'FALLO_CON_BLOQUEO_NUEVO' : 'FALLO';
    });

    if (resultado !== 'ACEPTADO') {
      await this.rechazar(
        usuario?.id ?? null,
        ahora,
        resultado === 'BLOQUEADO' ? { razon: 'BLOQUEADO' } : {},
      );
      if (resultado === 'FALLO_CON_BLOQUEO_NUEVO') {
        await this.auditoria.registrar({
          tipo: TipoEventoSeguridad.BLOQUEO_TEMPORAL,
          usuarioId: usuario?.id ?? null,
          ocurridoEn: ahora,
          detalle: { operacion: OPERACION, bloqueoMinutos: this.parametros.bloqueoMinutos },
        });
      }
      throw new CredencialesInvalidas();
    }

    const aceptado = usuario!;
    const identificador = generarIdentificadorSesion();
    const huella = huellaDeIdentificador(identificador);
    await this.sesiones.guardar(Sesion.iniciar({ huella, usuarioId: aceptado.id, ahora }));
    await this.auditoria.registrar({
      tipo: TipoEventoSeguridad.SESION_INICIADA,
      usuarioId: aceptado.id,
      ocurridoEn: ahora,
      // Solo un prefijo de la huella, nunca el identificador completo (FR-012).
      detalle: { sesion: huella.slice(0, 8) },
    });

    return {
      identificador,
      usuario: { id: aceptado.id, correo: aceptado.correo, rol: aceptado.rol },
    };
  }

  private rechazar(
    usuarioId: string | null,
    ocurridoEn: Date,
    extra: Record<string, unknown>,
  ): Promise<void> {
    return this.auditoria.registrar({
      tipo: TipoEventoSeguridad.ACCESO_RECHAZADO,
      usuarioId,
      ocurridoEn,
      detalle: { operacion: OPERACION, motivo: MotivoRechazo.CREDENCIALES, ...extra },
    });
  }

  private obtenerHashFalso(): Promise<string> {
    this.hashFalso ??= this.hash.hashear('contrasena-falsa-para-igualar-tiempos');
    return this.hashFalso;
  }
}
