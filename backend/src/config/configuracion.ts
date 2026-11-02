export interface Configuracion {
  entorno: string;
  esLocal: boolean;
  /** Si hay un proxy inverso de confianza delante que termina TLS y envía X-Forwarded-Proto. */
  confianzaProxy: boolean;
  puerto: number;
  baseDatos: {
    host: string;
    puerto: number;
    usuario: string;
    contrasena: string;
    nombre: string;
  };
  sesion: { inactividadMinutos: number };
  acceso: { intentosMaximos: number; bloqueoMinutos: number };
  primerAdministrador: { correo?: string; contrasena?: string; nombre: string };
}

function entero(valor: string | undefined, porDefecto: number): number {
  const n = Number(valor);
  return valor !== undefined && valor !== '' && Number.isInteger(n) && n > 0 ? n : porDefecto;
}

export function cargarConfiguracion(env: NodeJS.ProcessEnv = process.env): Configuracion {
  const entorno = env.ENTORNO ?? 'local';
  return {
    entorno,
    esLocal: entorno === 'local',
    confianzaProxy: ['true', '1'].includes((env.CONFIANZA_PROXY ?? '').toLowerCase()),
    puerto: entero(env.PUERTO, 3000),
    baseDatos: {
      host: env.BD_HOST ?? 'localhost',
      puerto: entero(env.BD_PUERTO, 5432),
      usuario: env.BD_USUARIO ?? 'marketplace',
      contrasena: env.BD_CONTRASENA ?? '',
      nombre: env.BD_NOMBRE ?? 'marketplace',
    },
    sesion: { inactividadMinutos: entero(env.SESION_INACTIVIDAD_MINUTOS, 30) },
    acceso: {
      intentosMaximos: entero(env.ACCESO_INTENTOS_MAXIMOS, 5),
      bloqueoMinutos: entero(env.ACCESO_BLOQUEO_MINUTOS, 15),
    },
    primerAdministrador: {
      correo: env.ADMIN_CORREO,
      contrasena: env.ADMIN_CONTRASENA,
      nombre: env.ADMIN_NOMBRE ?? 'Administrador',
    },
  };
}
