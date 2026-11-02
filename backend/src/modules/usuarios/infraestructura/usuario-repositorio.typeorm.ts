import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { RolCambiado, UsuarioRepositorio } from '../aplicacion/puertos/usuario-repositorio';
import { CorreoYaRegistrado, UltimoAdministrador, UsuarioNoEncontrado } from '../dominio/errores';
import { Rol } from '../dominio/rol';
import { Usuario } from '../dominio/usuario';
import { UsuarioEntidad } from './usuario.entidad';

const UNICIDAD_VIOLADA = '23505';

function aEntidad(usuario: Usuario): UsuarioEntidad {
  return Object.assign(new UsuarioEntidad(), {
    id: usuario.id,
    correo: usuario.correo,
    credencial: usuario.credencial,
    nombreCompleto: usuario.nombreCompleto,
    telefono: usuario.telefono,
    rol: usuario.rol,
    creadoEn: usuario.creadoEn,
    actualizadoEn: usuario.actualizadoEn,
  });
}

function aDominio(e: UsuarioEntidad): Usuario {
  return Usuario.reconstruir({
    id: e.id,
    correo: e.correo,
    credencial: e.credencial,
    nombreCompleto: e.nombreCompleto,
    telefono: e.telefono,
    rol: e.rol as Rol,
    creadoEn: e.creadoEn,
    actualizadoEn: e.actualizadoEn,
  });
}

@Injectable()
export class UsuarioRepositorioTypeorm implements UsuarioRepositorio {
  constructor(
    @InjectRepository(UsuarioEntidad) private readonly repositorio: Repository<UsuarioEntidad>,
    private readonly dataSource: DataSource,
  ) {}

  async guardar(usuario: Usuario): Promise<void> {
    try {
      await this.repositorio.insert(aEntidad(usuario));
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string })?.code === UNICIDAD_VIOLADA
      ) {
        throw new CorreoYaRegistrado();
      }
      throw error;
    }
  }

  async actualizar(usuario: Usuario): Promise<void> {
    const { id, ...campos } = aEntidad(usuario);
    await this.repositorio.update({ id }, campos);
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    const entidad = await this.repositorio.findOneBy({ id });
    return entidad ? aDominio(entidad) : null;
  }

  async buscarPorCorreo(correo: string): Promise<Usuario | null> {
    const entidad = await this.repositorio.findOneBy({ correo });
    return entidad ? aDominio(entidad) : null;
  }

  async existeAdministrador(): Promise<boolean> {
    return this.repositorio.existsBy({ rol: Rol.ADMINISTRADOR });
  }

  async cambiarRol(usuarioId: string, rolNuevo: Rol, ahora: Date): Promise<RolCambiado> {
    return this.dataSource.transaction(async (gestor) => {
      // Se bloquean primero las filas de Administradores, siempre en el mismo orden, para
      // serializar cambios simultáneos sin interbloqueos (FR-014b).
      const administradores: { id: string }[] = await gestor.query(
        `SELECT id FROM usuarios WHERE rol = $1 ORDER BY id FOR UPDATE`,
        [Rol.ADMINISTRADOR],
      );
      const objetivo: { rol: Rol }[] = await gestor.query(
        `SELECT rol FROM usuarios WHERE id = $1 FOR UPDATE`,
        [usuarioId],
      );
      if (objetivo.length === 0) throw new UsuarioNoEncontrado();

      const rolAnterior = objetivo[0].rol;
      if (
        rolAnterior === Rol.ADMINISTRADOR &&
        rolNuevo !== Rol.ADMINISTRADOR &&
        administradores.length <= 1
      ) {
        throw new UltimoAdministrador();
      }

      await gestor.query(`UPDATE usuarios SET rol = $1, actualizado_en = $2 WHERE id = $3`, [
        rolNuevo,
        ahora,
        usuarioId,
      ]);
      return { rolAnterior, rolNuevo };
    });
  }
}
