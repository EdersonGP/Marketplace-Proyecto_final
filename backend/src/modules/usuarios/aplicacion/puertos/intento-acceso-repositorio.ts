import { IntentoAcceso } from '../../dominio/intento-acceso';

export interface IntentoAccesoRepositorio {
  /**
   * Ejecuta `operacion` sobre el intento de acceso del correo (creándolo si no existe) con la
   * fila bloqueada hasta guardar el resultado, de modo que solicitudes simultáneas del mismo
   * correo se serializan y ninguna evade el límite de intentos (FR-003c).
   * `operacion` debe ser síncrona y sin efectos externos: solo reglas de dominio.
   */
  actualizar<T>(correo: string, operacion: (intento: IntentoAcceso) => T): Promise<T>;
}

export const INTENTO_ACCESO_REPOSITORIO = Symbol('IntentoAccesoRepositorio');
