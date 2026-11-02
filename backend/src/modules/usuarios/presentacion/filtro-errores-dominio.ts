import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import {
  AccesoDenegado,
  CorreoYaRegistrado,
  CredencialesInvalidas,
  DatosInvalidos,
  ErrorDeDominio,
  SesionInvalida,
  UltimoAdministrador,
  UsuarioNoEncontrado,
} from '../dominio/errores';

function estadoHttp(error: ErrorDeDominio): HttpStatus {
  if (error instanceof DatosInvalidos) return HttpStatus.BAD_REQUEST;
  if (error instanceof CorreoYaRegistrado) return HttpStatus.CONFLICT;
  if (error instanceof CredencialesInvalidas || error instanceof SesionInvalida) {
    return HttpStatus.UNAUTHORIZED;
  }
  if (error instanceof AccesoDenegado || error instanceof UltimoAdministrador) {
    return HttpStatus.FORBIDDEN;
  }
  if (error instanceof UsuarioNoEncontrado) return HttpStatus.NOT_FOUND;
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

/** Traduce los errores del dominio a respuestas HTTP claras, sin datos internos (FR-012). */
@Catch(ErrorDeDominio)
export class FiltroErroresDominio implements ExceptionFilter {
  catch(error: ErrorDeDominio, host: ArgumentsHost): void {
    const estado = estadoHttp(error);
    const respuesta = host.switchToHttp().getResponse<Response>();
    respuesta.status(estado).json({
      statusCode: estado,
      mensaje:
        estado === HttpStatus.INTERNAL_SERVER_ERROR
          ? 'Ocurrió un error interno. Intente de nuevo más tarde.'
          : error.message,
      ...(error instanceof DatosInvalidos ? { errores: error.campos } : {}),
    });
  }
}
