import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { ConsultarNegocio } from '../../../../src/modules/negocios/aplicacion/consultar-negocio';
import {
  NegocioNoEncontrado,
  SesionInvalida,
} from '../../../../src/modules/negocios/dominio/errores';
import { EstadoNegocio } from '../../../../src/modules/negocios/dominio/estado-negocio';
import { Negocio } from '../../../../src/modules/negocios/dominio/negocio';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { AuditoriaEnMemoria, NegocioRepositorioMemoria } from '../soporte/dobles';

// HU-08 · RF-10, RF-08 · FR-009 a FR-012
async function montar() {
  const reloj = new RelojSimulado();
  const negocios = new NegocioRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const negocio = Negocio.registrar({
    responsableId: 'u-vendedor-a',
    nombre: 'Panadería Don Pepe',
    descripcion: 'Pan fresco',
    ahora: reloj.ahora(),
  });
  await negocios.guardar(negocio);
  return {
    reloj,
    negocios,
    auditoria,
    negocio,
    caso: new ConsultarNegocio(negocios, reloj, auditoria),
  };
}

describe('ConsultarNegocio', () => {
  it.each(Object.values(Rol))('el rol %s puede consultar la información pública', async (rol) => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: { usuarioId: 'u-x', rol },
      negocioId: m.negocio.id,
    });

    expect(vista).toMatchObject({
      id: m.negocio.id,
      nombre: 'Panadería Don Pepe',
      estado: 'ACTIVO',
    });
  });

  it('un Negocio/Vendedor con su propio negocio puede consultar el de otro (solo lectura)', async () => {
    const m = await montar();
    const propio = Negocio.registrar({
      responsableId: 'u-vendedor-b',
      nombre: 'Mi negocio',
      ahora: m.reloj.ahora(),
    });
    await m.negocios.guardar(propio);

    const vista = await m.caso.ejecutar({
      actor: { usuarioId: 'u-vendedor-b', rol: Rol.NEGOCIO_VENDEDOR },
      negocioId: m.negocio.id,
    });

    expect(vista.id).toBe(m.negocio.id);
    expect(m.auditoria.eventos).toHaveLength(0);
  });

  it('sin ubicación registrada, la ubicación es nula y no hay error (HU-08 CA-02)', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: { usuarioId: 'u', rol: Rol.CLIENTE },
      negocioId: m.negocio.id,
    });

    expect(vista.ubicacion).toBeNull();
  });

  it('con ubicación registrada, la vista la incluye (HU-08 CA-02)', async () => {
    const m = await montar();
    m.negocio.cambiarUbicacion('Jr. Lima 45, Ayacucho', m.reloj.ahora());

    const vista = await m.caso.ejecutar({
      actor: { usuarioId: 'u', rol: Rol.CLIENTE },
      negocioId: m.negocio.id,
    });

    expect(vista.ubicacion).toBe('Jr. Lima 45, Ayacucho');
  });

  it('un negocio desactivado se devuelve con su estado y toda su información (FR-012)', async () => {
    const m = await montar();
    m.negocio.cambiarEstado(EstadoNegocio.DESACTIVADO, m.reloj.ahora());

    const vista = await m.caso.ejecutar({
      actor: { usuarioId: 'u', rol: Rol.CLIENTE },
      negocioId: m.negocio.id,
    });

    expect(vista).toMatchObject({
      estado: 'DESACTIVADO',
      nombre: 'Panadería Don Pepe',
      descripcion: 'Pan fresco',
    });
  });

  it('la vista nunca incluye al responsable', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: { usuarioId: 'u', rol: Rol.CLIENTE },
      negocioId: m.negocio.id,
    });

    expect(JSON.stringify(vista)).not.toContain('u-vendedor-a');
    expect(vista).not.toHaveProperty('responsableId');
  });

  it.each(['00000000-0000-4000-8000-000000000000', 'no-es-un-uuid', ''])(
    'un identificador inexistente o inválido (%p) → NegocioNoEncontrado',
    async (id) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({ actor: { usuarioId: 'u', rol: Rol.CLIENTE }, negocioId: id }),
      ).rejects.toThrow(NegocioNoEncontrado);
    },
  );

  it('sin actor → SesionInvalida y evento con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(m.caso.ejecutar({ actor: undefined, negocioId: m.negocio.id })).rejects.toThrow(
      SesionInvalida,
    );

    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CONSULTAR_NEGOCIO',
      motivo: MotivoRechazo.SIN_SESION,
    });
  });
});
