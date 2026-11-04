import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { NegocioRepositorio } from '../aplicacion/puertos/negocio-repositorio';
import { UsuarioYaTieneNegocio } from '../dominio/errores';
import { EstadoNegocio } from '../dominio/estado-negocio';
import { CambiosNegocio, Negocio } from '../dominio/negocio';
import { NegocioEntidad } from './negocio.entidad';

const UNICIDAD_VIOLADA = '23505';

function aDominio(e: NegocioEntidad): Negocio {
  return Negocio.reconstruir({
    id: e.id,
    responsableId: e.responsableId,
    nombre: e.nombre,
    descripcion: e.descripcion,
    categoria: e.categoria,
    horarioAtencion: e.horarioAtencion,
    contacto: e.contacto,
    ubicacion: e.ubicacion,
    estado: e.estado as EstadoNegocio,
    creadoEn: e.creadoEn,
    actualizadoEn: e.actualizadoEn,
  });
}

@Injectable()
export class NegocioRepositorioTypeorm implements NegocioRepositorio {
  constructor(
    @InjectRepository(NegocioEntidad) private readonly repositorio: Repository<NegocioEntidad>,
  ) {}

  async guardar(negocio: Negocio): Promise<void> {
    try {
      await this.repositorio.insert({
        id: negocio.id,
        responsableId: negocio.responsableId,
        nombre: negocio.nombre,
        descripcion: negocio.descripcion,
        categoria: negocio.categoria,
        horarioAtencion: negocio.horarioAtencion,
        contacto: negocio.contacto,
        ubicacion: negocio.ubicacion,
        estado: negocio.estado,
        creadoEn: negocio.creadoEn,
        actualizadoEn: negocio.actualizadoEn,
      });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string })?.code === UNICIDAD_VIOLADA
      ) {
        throw new UsuarioYaTieneNegocio();
      }
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<Negocio | null> {
    const entidad = await this.repositorio.findOneBy({ id });
    return entidad ? aDominio(entidad) : null;
  }

  async buscarPorResponsable(responsableId: string): Promise<Negocio | null> {
    const entidad = await this.repositorio.findOneBy({ responsableId });
    return entidad ? aDominio(entidad) : null;
  }

  async actualizarCampos(id: string, cambios: CambiosNegocio, ahora: Date): Promise<void> {
    if (Object.keys(cambios).length === 0) return;
    await this.repositorio.update({ id }, {
      ...cambios,
      actualizadoEn: ahora,
    } as QueryDeepPartialEntity<NegocioEntidad>);
  }

  async fijarEstado(id: string, estado: EstadoNegocio, ahora: Date): Promise<void> {
    await this.repositorio
      .createQueryBuilder()
      .update(NegocioEntidad)
      .set({ estado, actualizadoEn: ahora })
      .where('id = :id AND estado <> :estado', { id, estado })
      .execute();
  }
}
