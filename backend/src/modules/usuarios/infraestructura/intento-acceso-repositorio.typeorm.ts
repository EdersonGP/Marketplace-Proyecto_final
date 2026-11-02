import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IntentoAccesoRepositorio } from '../aplicacion/puertos/intento-acceso-repositorio';
import { IntentoAcceso } from '../dominio/intento-acceso';

interface FilaIntento {
  correo: string;
  fallos_consecutivos: number;
  bloqueado_hasta: Date | null;
}

@Injectable()
export class IntentoAccesoRepositorioTypeorm implements IntentoAccesoRepositorio {
  constructor(private readonly dataSource: DataSource) {}

  async actualizar<T>(correo: string, operacion: (intento: IntentoAcceso) => T): Promise<T> {
    return this.dataSource.transaction(async (gestor) => {
      // Garantiza que la fila exista y luego la bloquea: los demás intentos del mismo correo
      // esperan aquí hasta que esta transacción confirme.
      await gestor.query(
        `INSERT INTO intentos_acceso (correo, fallos_consecutivos, bloqueado_hasta)
         VALUES ($1, 0, NULL) ON CONFLICT (correo) DO NOTHING`,
        [correo],
      );
      const filas: FilaIntento[] = await gestor.query(
        `SELECT correo, fallos_consecutivos, bloqueado_hasta
           FROM intentos_acceso WHERE correo = $1 FOR UPDATE`,
        [correo],
      );
      const intento = IntentoAcceso.reconstruir({
        correo,
        fallosConsecutivos: filas[0].fallos_consecutivos,
        bloqueadoHasta: filas[0].bloqueado_hasta,
      });

      const resultado = operacion(intento);

      await gestor.query(
        `UPDATE intentos_acceso SET fallos_consecutivos = $2, bloqueado_hasta = $3 WHERE correo = $1`,
        [correo, intento.fallosConsecutivos, intento.bloqueadoHasta],
      );
      return resultado;
    });
  }
}
