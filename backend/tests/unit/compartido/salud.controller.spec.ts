import { HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { DataSource } from 'typeorm';
import { SaludController } from '../../../src/compartido/salud.controller';

// RNF-07 · QA-06 (funcionalidad 003): comprobación de disponibilidad básica
describe('SaludController', () => {
  const respuesta = () => {
    const res = { status: jest.fn() } as unknown as Response;
    return res;
  };

  it('responde ok cuando la base de datos contesta', async () => {
    const dataSource = { query: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const res = respuesta();

    const cuerpo = await new SaludController(dataSource as unknown as DataSource).comprobar(res);

    expect(cuerpo).toEqual({ estado: 'ok', baseDatos: 'ok' });
    expect(res.status).not.toHaveBeenCalled();
  });

  it('responde 503 degradado, sin detalles internos, cuando la base de datos no contesta', async () => {
    const dataSource = {
      query: jest.fn().mockRejectedValue(new Error('password authentication failed')),
    };
    const res = respuesta();

    const cuerpo = await new SaludController(dataSource as unknown as DataSource).comprobar(res);

    expect(res.status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(cuerpo).toEqual({ estado: 'degradado', baseDatos: 'sin respuesta' });
    expect(JSON.stringify(cuerpo)).not.toContain('password');
  });
});
