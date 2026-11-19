import { Controller, Get, INestApplication, Module, UseGuards } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { configurarAplicacion } from '../../../src/compartido/configurar-aplicacion';
import { cargarConfiguracion } from '../../../src/config/configuracion';
import { AppModule } from '../../../src/app.module';
import { RELOJ as RELOJ_NEGOCIOS } from '../../../src/modules/negocios/aplicacion/puertos/reloj';
import { RELOJ as RELOJ_PRODUCTOS } from '../../../src/modules/productos/aplicacion/puertos/reloj';
import { RELOJ } from '../../../src/modules/usuarios/aplicacion/puertos/reloj';
import {
  Actor,
  ActorActual,
  GuardiaAutenticacion,
  UsuariosModule,
} from '../../../src/modules/usuarios';
import { RelojSimulado } from '../../soporte/reloj-simulado';
import { asegurarBaseDatosDePruebas, limpiarTablas, migrar } from './base-datos';

/**
 * Ruta protegida mínima, definida en un módulo "consumidor" ajeno a Usuarios: demuestra que otro
 * módulo usa la guardia solo a través del index.ts del módulo (ADR-001, ADR-006).
 */
@Controller('prueba')
class ControladorProtegido {
  @Get('protegida')
  @UseGuards(GuardiaAutenticacion)
  protegida(@ActorActual() actor: Actor) {
    return { actor };
  }
}

@Module({ imports: [UsuariosModule], controllers: [ControladorProtegido] })
class ModuloConsumidor {}

export interface OpcionesAplicacion {
  reloj?: RelojSimulado;
  /** "produccion" activa Secure en la cookie y la exigencia de HTTPS (RNF-12). */
  entorno?: 'local' | 'produccion';
  /** Simula un proxy inverso de confianza que envía X-Forwarded-Proto (CONFIANZA_PROXY). */
  confianzaProxy?: boolean;
}

export interface AplicacionDePrueba {
  app: INestApplication;
  dataSource: DataSource;
  reloj: RelojSimulado;
  limpiar(): Promise<void>;
  cerrar(): Promise<void>;
}

export async function crearAplicacion(
  opciones: OpcionesAplicacion = {},
): Promise<AplicacionDePrueba> {
  await asegurarBaseDatosDePruebas();
  const reloj = opciones.reloj ?? new RelojSimulado();
  const entornoAnterior = process.env.ENTORNO;
  const proxyAnterior = process.env.CONFIANZA_PROXY;
  process.env.ENTORNO = opciones.entorno ?? 'local';
  process.env.CONFIANZA_PROXY = String(opciones.confianzaProxy ?? false);

  const modulo = await Test.createTestingModule({ imports: [AppModule, ModuloConsumidor] })
    .overrideProvider(RELOJ)
    .useValue(reloj)
    .overrideProvider(RELOJ_NEGOCIOS)
    .useValue(reloj)
    .overrideProvider(RELOJ_PRODUCTOS)
    .useValue(reloj)
    .compile();
  const app = modulo.createNestApplication();
  configurarAplicacion(app, cargarConfiguracion());
  await app.init();
  process.env.ENTORNO = entornoAnterior;
  if (proxyAnterior === undefined) delete process.env.CONFIANZA_PROXY;
  else process.env.CONFIANZA_PROXY = proxyAnterior;

  const dataSource = app.get(DataSource);
  await migrar(dataSource);

  return {
    app,
    dataSource,
    reloj,
    limpiar: () => limpiarTablas(dataSource),
    cerrar: () => app.close(),
  };
}

export const REGISTRO_VALIDO = {
  correo: 'ana@ejemplo.com',
  contrasena: 'contrasena-valida',
  nombreCompleto: 'Ana Pérez',
};
