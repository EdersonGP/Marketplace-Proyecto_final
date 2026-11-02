import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SesionRepositorio } from '../aplicacion/puertos/sesion-repositorio';
import { Sesion } from '../dominio/sesion';
import { SesionEntidad } from './sesion.entidad';

@Injectable()
export class SesionRepositorioTypeorm implements SesionRepositorio {
  constructor(
    @InjectRepository(SesionEntidad) private readonly repositorio: Repository<SesionEntidad>,
  ) {}

  async guardar(sesion: Sesion): Promise<void> {
    await this.repositorio.insert({
      huella: sesion.huella,
      usuarioId: sesion.usuarioId,
      creadaEn: sesion.creadaEn,
      ultimaActividadEn: sesion.ultimaActividadEn,
      cerradaEn: sesion.cerradaEn,
    });
  }

  async actualizar(sesion: Sesion): Promise<void> {
    await this.repositorio.update(
      { huella: sesion.huella },
      { ultimaActividadEn: sesion.ultimaActividadEn, cerradaEn: sesion.cerradaEn },
    );
  }

  async buscarPorHuella(huella: string): Promise<Sesion | null> {
    const e = await this.repositorio.findOneBy({ huella });
    return e
      ? Sesion.reconstruir({
          huella: e.huella,
          usuarioId: e.usuarioId,
          creadaEn: e.creadaEn,
          ultimaActividadEn: e.ultimaActividadEn,
          cerradaEn: e.cerradaEn,
        })
      : null;
  }
}
