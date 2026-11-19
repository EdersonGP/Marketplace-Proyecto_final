import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { Response } from 'express';
import { DataSource } from 'typeorm';

/**
 * Comprobación de disponibilidad básica (RNF-07, QA-06 de la funcionalidad 003): indica si la API
 * responde y si la base de datos contesta. Es pública y no expone datos internos ni de usuarios.
 */
@Controller('salud')
export class SaludController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  async comprobar(@Res({ passthrough: true }) respuesta: Response) {
    try {
      await this.dataSource.query('SELECT 1');
      return { estado: 'ok', baseDatos: 'ok' };
    } catch {
      respuesta.status(HttpStatus.SERVICE_UNAVAILABLE);
      return { estado: 'degradado', baseDatos: 'sin respuesta' };
    }
  }
}
