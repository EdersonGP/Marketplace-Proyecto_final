import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Configuracion } from '../../config/configuracion';
import { CONFIGURACION } from '../../config/configuracion.module';
import {
  AuditoriaModule,
  REGISTRO_EVENTOS_SEGURIDAD,
  RegistroEventosSeguridad,
} from '../auditoria';
import { ActualizarPerfil } from './aplicacion/actualizar-perfil';
import { CambiarRolUsuario } from './aplicacion/cambiar-rol-usuario';
import { CerrarSesion } from './aplicacion/cerrar-sesion';
import { CrearPrimerAdministrador } from './aplicacion/crear-primer-administrador';
import { IniciarSesion } from './aplicacion/iniciar-sesion';
import { ObtenerPerfil } from './aplicacion/obtener-perfil';
import { PARAMETROS_SEGURIDAD, ParametrosSeguridad } from './aplicacion/parametros-seguridad';
import { HASH_CREDENCIALES, HashCredenciales } from './aplicacion/puertos/hash-credenciales';
import {
  INTENTO_ACCESO_REPOSITORIO,
  IntentoAccesoRepositorio,
} from './aplicacion/puertos/intento-acceso-repositorio';
import { RELOJ, Reloj } from './aplicacion/puertos/reloj';
import { SESION_REPOSITORIO, SesionRepositorio } from './aplicacion/puertos/sesion-repositorio';
import { USUARIO_REPOSITORIO, UsuarioRepositorio } from './aplicacion/puertos/usuario-repositorio';
import { RegistrarUsuario } from './aplicacion/registrar-usuario';
import { ValidarSesion } from './aplicacion/validar-sesion';
import { HashCredencialesArgon2 } from './infraestructura/hash-credenciales.argon2';
import { IntentoAccesoRepositorioTypeorm } from './infraestructura/intento-acceso-repositorio.typeorm';
import { IntentoAccesoEntidad } from './infraestructura/intento-acceso.entidad';
import { RelojSistema } from './infraestructura/reloj-sistema';
import { SesionRepositorioTypeorm } from './infraestructura/sesion-repositorio.typeorm';
import { SesionEntidad } from './infraestructura/sesion.entidad';
import { UsuarioRepositorioTypeorm } from './infraestructura/usuario-repositorio.typeorm';
import { UsuarioEntidad } from './infraestructura/usuario.entidad';
import { AuthController } from './presentacion/auth.controller';
import { GuardiaAutenticacion } from './presentacion/guardia-autenticacion';
import { GuardiaRoles } from './presentacion/guardia-roles';
import { PerfilController } from './presentacion/perfil.controller';
import { UsuariosController } from './presentacion/usuarios.controller';

@Module({
  imports: [
    AuditoriaModule,
    TypeOrmModule.forFeature([UsuarioEntidad, SesionEntidad, IntentoAccesoEntidad]),
  ],
  controllers: [AuthController, UsuariosController, PerfilController],
  providers: [
    { provide: RELOJ, useClass: RelojSistema },
    { provide: HASH_CREDENCIALES, useClass: HashCredencialesArgon2 },
    { provide: USUARIO_REPOSITORIO, useClass: UsuarioRepositorioTypeorm },
    { provide: SESION_REPOSITORIO, useClass: SesionRepositorioTypeorm },
    { provide: INTENTO_ACCESO_REPOSITORIO, useClass: IntentoAccesoRepositorioTypeorm },
    {
      provide: PARAMETROS_SEGURIDAD,
      inject: [CONFIGURACION],
      useFactory: (config: Configuracion): ParametrosSeguridad => ({
        inactividadMinutos: config.sesion.inactividadMinutos,
        intentosMaximos: config.acceso.intentosMaximos,
        bloqueoMinutos: config.acceso.bloqueoMinutos,
      }),
    },
    {
      provide: RegistrarUsuario,
      inject: [USUARIO_REPOSITORIO, HASH_CREDENCIALES, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        usuarios: UsuarioRepositorio,
        hash: HashCredenciales,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new RegistrarUsuario(usuarios, hash, reloj, auditoria),
    },
    {
      provide: IniciarSesion,
      inject: [
        USUARIO_REPOSITORIO,
        SESION_REPOSITORIO,
        INTENTO_ACCESO_REPOSITORIO,
        HASH_CREDENCIALES,
        RELOJ,
        REGISTRO_EVENTOS_SEGURIDAD,
        PARAMETROS_SEGURIDAD,
      ],
      useFactory: (
        usuarios: UsuarioRepositorio,
        sesiones: SesionRepositorio,
        intentos: IntentoAccesoRepositorio,
        hash: HashCredenciales,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
        parametros: ParametrosSeguridad,
      ) => new IniciarSesion(usuarios, sesiones, intentos, hash, reloj, auditoria, parametros),
    },
    {
      provide: CerrarSesion,
      inject: [SESION_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        sesiones: SesionRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new CerrarSesion(sesiones, reloj, auditoria),
    },
    {
      provide: ValidarSesion,
      inject: [SESION_REPOSITORIO, USUARIO_REPOSITORIO, RELOJ, PARAMETROS_SEGURIDAD],
      useFactory: (
        sesiones: SesionRepositorio,
        usuarios: UsuarioRepositorio,
        reloj: Reloj,
        parametros: ParametrosSeguridad,
      ) => new ValidarSesion(sesiones, usuarios, reloj, parametros),
    },
    {
      provide: CambiarRolUsuario,
      inject: [USUARIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        usuarios: UsuarioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new CambiarRolUsuario(usuarios, reloj, auditoria),
    },
    {
      provide: CrearPrimerAdministrador,
      inject: [USUARIO_REPOSITORIO, HASH_CREDENCIALES, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        usuarios: UsuarioRepositorio,
        hash: HashCredenciales,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new CrearPrimerAdministrador(usuarios, hash, reloj, auditoria),
    },
    {
      provide: ObtenerPerfil,
      inject: [USUARIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        usuarios: UsuarioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new ObtenerPerfil(usuarios, reloj, auditoria),
    },
    {
      provide: ActualizarPerfil,
      inject: [USUARIO_REPOSITORIO, RELOJ, REGISTRO_EVENTOS_SEGURIDAD],
      useFactory: (
        usuarios: UsuarioRepositorio,
        reloj: Reloj,
        auditoria: RegistroEventosSeguridad,
      ) => new ActualizarPerfil(usuarios, reloj, auditoria),
    },
    GuardiaAutenticacion,
    GuardiaRoles,
  ],
  // Contrato para otros módulos: lo necesario para usar GuardiaAutenticacion en sus rutas.
  exports: [
    ValidarSesion,
    RELOJ,
    AuditoriaModule,
    GuardiaAutenticacion,
    GuardiaRoles,
    CrearPrimerAdministrador,
  ],
})
export class UsuariosModule {}
