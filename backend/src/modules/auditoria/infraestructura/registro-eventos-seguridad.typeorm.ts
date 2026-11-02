import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import {
  EventoSeguridad,
  RegistroEventosSeguridad,
} from '../aplicacion/puertos/registro-eventos-seguridad';
import { EventoSeguridadEntidad } from './evento-seguridad.entidad';

@Injectable()
export class RegistroEventosSeguridadTypeorm implements RegistroEventosSeguridad {
  constructor(
    @InjectRepository(EventoSeguridadEntidad)
    private readonly repositorio: Repository<EventoSeguridadEntidad>,
  ) {}

  async registrar(evento: EventoSeguridad): Promise<void> {
    await this.repositorio.insert({
      tipo: evento.tipo,
      usuarioId: evento.usuarioId ?? null,
      ocurridoEn: evento.ocurridoEn,
      detalle: (evento.detalle ?? {}) as QueryDeepPartialEntity<Record<string, unknown>>,
    });
  }
}
