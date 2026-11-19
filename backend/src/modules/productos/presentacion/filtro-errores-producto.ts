import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { AccesoDenegado, DatosInvalidos, ErrorDeDominio, SesionInvalida } from '../dominio/errores';

function estadoHttp(error: ErrorDeDominio): HttpStatus {
  if (error instanceof DatosInvalidos) return HttpStatus.BAD_REQUEST;
  if (error instanceof SesionInvalida) return HttpStatus.UNAUTHORIZED;
  if (error instanceof AccesoDenegado) return HttpStatus.FORBIDDEN;
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

/**
 * Traduce los errores del dominio de Productos a respuestas HTTP claras, sin datos internos. Un
 * producto ajeno o inexistente es siempre 403, nunca 404 (A-9).
 */
@Catch(ErrorDeDominio)
export class FiltroErroresProducto implements ExceptionFilter {
  catch(error: ErrorDeDominio, host: ArgumentsHost): void {
    const estado = estadoHttp(error);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(estado)
      .json({
        statusCode: estado,
        mensaje:
          estado === HttpStatus.INTERNAL_SERVER_ERROR
            ? 'Ocurrió un error interno. Intente de nuevo más tarde.'
            : error.message,
        ...(error instanceof DatosInvalidos ? { errores: error.campos } : {}),
      });
  }
}
