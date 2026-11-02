import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { Request } from 'express';
import { Actor } from '../dominio/actor';

export const NOMBRE_COOKIE_SESION = 'sesion';

export interface SolicitudAutenticada extends Request {
  actor?: Actor;
  identificadorSesion?: string;
}

/** Actor de la sesión validada por la guardia de autenticación. */
export const ActorActual = createParamDecorator((_dato: unknown, contexto: ExecutionContext) => {
  return contexto.switchToHttp().getRequest<SolicitudAutenticada>().actor;
});

/** Valor de la cookie de sesión; solo para cerrar la sesión propia. */
export const IdentificadorSesion = createParamDecorator(
  (_dato: unknown, contexto: ExecutionContext) => {
    return contexto.switchToHttp().getRequest<SolicitudAutenticada>().identificadorSesion;
  },
);
