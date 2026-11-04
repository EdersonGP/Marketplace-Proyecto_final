import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import {
  AccesoDenegado,
  DatosInvalidos,
  ErrorDeDominio,
  NegocioNoEncontrado,
  SesionInvalida,
  UsuarioYaTieneNegocio,
} from '../dominio/errores';

function estadoHttp(error: ErrorDeDominio): HttpStatus {
  if (error instanceof DatosInvalidos) return HttpStatus.BAD_REQUEST;
  if (error instanceof SesionInvalida) return HttpStatus.UNAUTHORIZED;
  if (error instanceof AccesoDenegado) return HttpStatus.FORBIDDEN;
  if (error instanceof NegocioNoEncontrado) return HttpStatus.NOT_FOUND;
  if (error instanceof UsuarioYaTieneNegocio) return HttpStatus.CONFLICT;
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

/** Traduce los errores del dominio de Negocios a respuestas HTTP claras, sin datos internos. */
@Catch(ErrorDeDominio)
export class FiltroErroresNegocio implements ExceptionFilter {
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
