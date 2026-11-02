import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * Filtro global (FR-012): mensajes claros, sin datos internos ni credenciales.
 * Los errores no previstos se registran en el servidor pero se responden de forma genérica.
 */
@Catch()
export class FiltroExcepciones implements ExceptionFilter {
  private readonly logger = new Logger(FiltroExcepciones.name);

  catch(excepcion: unknown, host: ArgumentsHost): void {
    const respuesta = host.switchToHttp().getResponse<Response>();

    if (excepcion instanceof HttpException) {
      const estado = excepcion.getStatus();
      const cuerpo = excepcion.getResponse();
      const detalle = typeof cuerpo === 'object' ? (cuerpo as Record<string, unknown>) : {};
      const mensajes = Array.isArray(detalle.message) ? (detalle.message as string[]) : undefined;
      respuesta.status(estado).json({
        statusCode: estado,
        mensaje:
          mensajes !== undefined
            ? 'Hay datos obligatorios faltantes o inválidos.'
            : typeof detalle.message === 'string'
              ? detalle.message
              : excepcion.message,
        ...(mensajes ? { errores: mensajes } : {}),
      });
      return;
    }

    this.logger.error(excepcion instanceof Error ? excepcion.stack : String(excepcion));
    respuesta.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      mensaje: 'Ocurrió un error interno. Intente de nuevo más tarde.',
    });
  }
}
