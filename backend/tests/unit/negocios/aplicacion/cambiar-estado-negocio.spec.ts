import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { CambiarEstadoNegocio } from '../../../../src/modules/negocios/aplicacion/cambiar-estado-negocio';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/negocios/dominio/errores';
import { EstadoNegocio } from '../../../../src/modules/negocios/dominio/estado-negocio';
import { Negocio } from '../../../../src/modules/negocios/dominio/negocio';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { AuditoriaEnMemoria, NegocioRepositorioMemoria } from '../soporte/dobles';

// HU-07 · RF-09 · FR-005, FR-008, FR-009, FR-013
async function montar() {
  const reloj = new RelojSimulado();
  const negocios = new NegocioRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const crear = async (responsableId: string, nombre: string) => {
    const negocio = Negocio.registrar({ responsableId, nombre, ahora: reloj.ahora() });
    await negocios.guardar(negocio);
    return negocio;
  };
  const negocioA = await crear('u-a', 'Negocio A');
  const negocioB = await crear('u-b', 'Negocio B');
  return {
    reloj,
    negocios,
    auditoria,
    negocioA,
    negocioB,
    caso: new CambiarEstadoNegocio(negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };

describe('CambiarEstadoNegocio', () => {
  it('desactiva y reactiva el negocio propio y el estado queda en la vista (HU-07 CA-01 y CA-02)', async () => {
    const m = await montar();

    const desactivado = await m.caso.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      estado: EstadoNegocio.DESACTIVADO,
    });
    expect(desactivado.estado).toBe('DESACTIVADO');
    expect((await m.negocios.buscarPorId(m.negocioA.id))?.estado).toBe(EstadoNegocio.DESACTIVADO);

    const activado = await m.caso.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      estado: EstadoNegocio.ACTIVO,
    });
    expect(activado.estado).toBe('ACTIVO');
  });

  it('pedir el estado que ya tiene no cambia nada ni falla', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      estado: 'ACTIVO',
    });

    expect(vista.estado).toBe('ACTIVO');
    expect(m.negocioA.actualizadoEn).toEqual(m.reloj.ahora());
    expect(m.auditoria.eventos).toHaveLength(0);
  });

  it('con una lectura desactualizada persiste igualmente el estado pedido y responde lo persistido', async () => {
    const m = await montar();
    m.negocioA.cambiarEstado(EstadoNegocio.DESACTIVADO, m.reloj.ahora()); // otro cambio ya lo desactivó
    const obsoleto = Negocio.reconstruir({
      id: m.negocioA.id,
      responsableId: m.negocioA.responsableId,
      nombre: m.negocioA.nombre,
      descripcion: m.negocioA.descripcion,
      categoria: m.negocioA.categoria,
      horarioAtencion: m.negocioA.horarioAtencion,
      contacto: m.negocioA.contacto,
      ubicacion: m.negocioA.ubicacion,
      estado: EstadoNegocio.ACTIVO,
      creadoEn: m.negocioA.creadoEn,
      actualizadoEn: m.negocioA.creadoEn,
    });
    const leer = m.negocios.buscarPorId.bind(m.negocios);
    let primera = true;
    m.negocios.buscarPorId = async (id: string) => {
      if (primera && id === m.negocioA.id) {
        primera = false;
        return obsoleto; // la primera lectura devuelve el estado anterior
      }
      return leer(id);
    };

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      estado: 'ACTIVO',
    });

    expect((await leer(m.negocioA.id))?.estado).toBe(EstadoNegocio.ACTIVO);
    expect(vista.estado).toBe('ACTIVO');
  });

  it('cambiar el estado no altera la información ni la ubicación', async () => {
    const m = await montar();
    m.negocioA.cambiarUbicacion('Av. 1', m.reloj.ahora());

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      estado: 'DESACTIVADO',
    });

    expect(vista).toMatchObject({ nombre: 'Negocio A', ubicacion: 'Av. 1' });
  });

  it('el responsable de A no puede cambiar el estado de B: PERTENENCIA, evento y B intacto', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: vendedorA, negocioId: m.negocioB.id, estado: 'DESACTIVADO' }),
    ).rejects.toThrow(AccesoDenegado);

    expect((await m.negocios.buscarPorId(m.negocioB.id))?.estado).toBe(EstadoNegocio.ACTIVO);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe('u-a');
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CAMBIAR_ESTADO_NEGOCIO',
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

  it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
    'el rol %s → AccesoDenegado con motivo ROL',
    async (rol) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({
          actor: { usuarioId: 'u-a', rol },
          negocioId: m.negocioA.id,
          estado: 'DESACTIVADO',
        }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.ROL,
      });
      expect((await m.negocios.buscarPorId(m.negocioA.id))?.estado).toBe(EstadoNegocio.ACTIVO);
    },
  );

  it('un negocio inexistente se rechaza como uno ajeno (AccesoDenegado)', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({
        actor: vendedorA,
        negocioId: '00000000-0000-4000-8000-000000000000',
        estado: 'DESACTIVADO',
      }),
    ).rejects.toThrow(AccesoDenegado);
  });

  it('sin actor → SesionInvalida con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: undefined, negocioId: m.negocioA.id, estado: 'DESACTIVADO' }),
    ).rejects.toThrow(SesionInvalida);

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });

  it.each(['SUSPENDIDO', '', null, 1])(
    'un valor de estado inválido (%p) → DatosInvalidos y sin cambios',
    async (estado) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({ actor: vendedorA, negocioId: m.negocioA.id, estado }),
      ).rejects.toThrow(DatosInvalidos);

      expect((await m.negocios.buscarPorId(m.negocioA.id))?.estado).toBe(EstadoNegocio.ACTIVO);
    },
  );
});
