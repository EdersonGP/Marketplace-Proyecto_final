import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { Configuracion } from '../config/configuracion';
import { FiltroExcepciones } from './filtro-excepciones';

/**
 * Configuración HTTP común a la aplicación y a las pruebas de integración:
 * cabeceras de seguridad, cookies, exigencia de HTTPS fuera del entorno local (RNF-12),
 * validación de forma de los DTO y filtro global de excepciones.
 */
export function configurarAplicacion(app: INestApplication, config: Configuracion): void {
  const express = app.getHttpAdapter().getInstance();

  // Solo se confía en X-Forwarded-Proto si hay un proxy inverso de confianza (CONFIANZA_PROXY);
  // de lo contrario cualquier cliente podría falsificarla para evadir la exigencia de HTTPS.
  if (!config.esLocal && config.confianzaProxy) {
    express.set('trust proxy', 1);
  }

  app.use(helmet());
  app.use(cookieParser());

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (config.esLocal || req.secure) {
      next();
      return;
    }
    res.status(403).json({
      statusCode: 403,
      mensaje: 'Esta API solo acepta conexiones cifradas (HTTPS).',
    });
  });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new FiltroExcepciones());
}
