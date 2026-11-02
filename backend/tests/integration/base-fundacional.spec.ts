import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { REGISTRO_EVENTOS_SEGURIDAD, RegistroEventosSeguridad } from '../../src/modules/auditoria';
import { Rol } from '../../src/modules/usuarios/dominio/rol';
import { Usuario } from '../../src/modules/usuarios/dominio/usuario';
import { UsuarioRepositorioTypeorm } from '../../src/modules/usuarios/infraestructura/usuario-repositorio.typeorm';
import { UsuarioEntidad } from '../../src/modules/usuarios/infraestructura/usuario.entidad';
import { CorreoYaRegistrado } from '../../src/modules/usuarios/dominio/errores';
import { asegurarBaseDatosDePruebas, limpiarTablas, migrar } from './soporte/base-datos';

describe('Base fundacional (T006, T014, T019, T020)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    await asegurarBaseDatosDePruebas();
    const modulo = await Test.createTestingModule({
      imports: [AppModule, TypeOrmModule.forFeature([UsuarioEntidad])],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);
    await migrar(dataSource);
  });

  beforeEach(async () => {
    await limpiarTablas(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('registra un evento de seguridad con usuario opcional y fecha y hora', async () => {
    const registro = app.get<RegistroEventosSeguridad>(REGISTRO_EVENTOS_SEGURIDAD);
    const ocurridoEn = new Date('2026-01-01T12:00:00.000Z');

    await registro.registrar({
      tipo: 'ACCESO_RECHAZADO',
      ocurridoEn,
      detalle: { motivo: 'CREDENCIALES' },
    });

    const filas = await dataSource.query('SELECT * FROM eventos_seguridad');
    expect(filas).toHaveLength(1);
    expect(filas[0].tipo).toBe('ACCESO_RECHAZADO');
    expect(filas[0].usuario_id).toBeNull();
    expect(new Date(filas[0].ocurrido_en)).toEqual(ocurridoEn);
    expect(filas[0].detalle).toEqual({ motivo: 'CREDENCIALES' });
  });

  describe('repositorio de usuarios', () => {
    const crear = (correo: string, rol?: Rol) =>
      Usuario.registrar({
        correo,
        contrasena: 'contrasena-valida',
        nombreCompleto: 'Ana Pérez',
        credencial: 'hash-de-prueba',
        ahora: new Date('2026-01-01T12:00:00.000Z'),
        rol,
      });

    const repositorio = () =>
      new UsuarioRepositorioTypeorm(dataSource.getRepository(UsuarioEntidad), dataSource);

    it('guarda y recupera un usuario por id y por correo', async () => {
      const usuario = crear('ana@ejemplo.com');
      await repositorio().guardar(usuario);

      const porId = await repositorio().buscarPorId(usuario.id);
      const porCorreo = await repositorio().buscarPorCorreo('ana@ejemplo.com');

      expect(porId?.correo).toBe('ana@ejemplo.com');
      expect(porId?.rol).toBe(Rol.CLIENTE);
      expect(porCorreo?.id).toBe(usuario.id);
      expect(await repositorio().buscarPorId('00000000-0000-4000-8000-000000000000')).toBeNull();
    });

    it('rechaza un correo repetido con CorreoYaRegistrado', async () => {
      await repositorio().guardar(crear('ana@ejemplo.com'));

      await expect(repositorio().guardar(crear('ana@ejemplo.com'))).rejects.toBeInstanceOf(
        CorreoYaRegistrado,
      );
    });

    it('indica si existe algún Administrador', async () => {
      expect(await repositorio().existeAdministrador()).toBe(false);
      await repositorio().guardar(crear('admin@ejemplo.com', Rol.ADMINISTRADOR));
      expect(await repositorio().existeAdministrador()).toBe(true);
    });
  });
});
