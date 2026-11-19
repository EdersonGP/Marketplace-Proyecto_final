import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { ProductoRepositorio } from '../aplicacion/puertos/producto-repositorio';
import { DatosInvalidos } from '../dominio/errores';
import { EstadoProducto } from '../dominio/estado-producto';
import { Precio } from '../dominio/precio';
import { CambiosProducto, Producto } from '../dominio/producto';
import { ProductoEntidad } from './producto.entidad';

const CHECK_VIOLADO = '23514';
const RESTRICCION_PUBLICADO_CON_PRECIO = 'ck_productos_publicado_con_precio';

function aDominio(e: ProductoEntidad): Producto {
  return Producto.reconstruir({
    id: e.id,
    negocioId: e.negocioId,
    nombre: e.nombre,
    descripcion: e.descripcion,
    categoria: e.categoria,
    precio: e.precio === null ? null : Precio.desde(e.precio),
    estado: e.estado as EstadoProducto,
    publicado: e.publicado,
    creadoEn: e.creadoEn,
    actualizadoEn: e.actualizadoEn,
  });
}

/** Traduce la violación de «publicado exige precio» (D-2) a un error de dominio con el campo. */
function traducirErrorDePublicacion(error: unknown): never {
  if (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string; constraint?: string })?.code === CHECK_VIOLADO &&
    (error.driverError as { constraint?: string }).constraint === RESTRICCION_PUBLICADO_CON_PRECIO
  ) {
    throw new DatosInvalidos({ precio: 'Un producto publicado debe tener precio.' });
  }
  throw error;
}

@Injectable()
export class ProductoRepositorioTypeorm implements ProductoRepositorio {
  constructor(
    @InjectRepository(ProductoEntidad) private readonly repositorio: Repository<ProductoEntidad>,
  ) {}

  async guardar(producto: Producto): Promise<void> {
    await this.repositorio.insert({
      id: producto.id,
      negocioId: producto.negocioId,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      categoria: producto.categoria,
      precio: producto.precio ? producto.precio.aTexto() : null,
      estado: producto.estado,
      publicado: producto.publicado,
      creadoEn: producto.creadoEn,
      actualizadoEn: producto.actualizadoEn,
    });
  }

  async buscarPorId(id: string): Promise<Producto | null> {
    const entidad = await this.repositorio.findOneBy({ id });
    return entidad ? aDominio(entidad) : null;
  }

  async actualizarCampos(id: string, cambios: CambiosProducto, ahora: Date): Promise<void> {
    if (Object.keys(cambios).length === 0) return;
    const { precio, ...resto } = cambios;
    const columnas: Record<string, unknown> = { ...resto, actualizadoEn: ahora };
    if (precio !== undefined) columnas.precio = precio === null ? null : precio.aTexto();
    try {
      await this.repositorio.update({ id }, columnas as QueryDeepPartialEntity<ProductoEntidad>);
    } catch (error) {
      traducirErrorDePublicacion(error);
    }
  }

  async fijarEstado(id: string, estado: EstadoProducto, ahora: Date): Promise<void> {
    await this.repositorio
      .createQueryBuilder()
      .update(ProductoEntidad)
      .set({ estado, actualizadoEn: ahora })
      .where('id = :id AND estado <> :estado', { id, estado })
      .execute();
  }

  async fijarPublicacion(id: string, publicado: boolean, ahora: Date): Promise<void> {
    try {
      await this.repositorio
        .createQueryBuilder()
        .update(ProductoEntidad)
        .set({ publicado, actualizadoEn: ahora })
        .where('id = :id AND publicado <> :publicado', { id, publicado })
        .execute();
    } catch (error) {
      traducirErrorDePublicacion(error);
    }
  }
}
