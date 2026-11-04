import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { ActualizarNegocio } from '../../../../src/modules/negocios/aplicacion/actualizar-negocio';
import { RegistrarUbicacion } from '../../../../src/modules/negocios/aplicacion/registrar-ubicacion';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/negocios/dominio/errores';
import { EstadoNegocio } from '../../../../src/modules/negocios/dominio/estado-negocio';
import { Negocio } from '../../../../src/modules/negocios/dominio/negocio';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { AuditoriaEnMemoria, NegocioRepositorioMemoria } from '../soporte/dobles';

// HU-06 · RF-07, RF-08 · FR-006, FR-007, FR-013, FR-014, FR-015
async function montar() {
  const reloj = new RelojSimulado();
  const negocios = new NegocioRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const crear = async (responsableId: string, nombre: string) => {
    const negocio = Negocio.registrar({
      responsableId,
      nombre,
      descripcion: 'Descripción original',
      categoria: 'Categoría original',
      ahora: reloj.ahora(),
    });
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
    actualizar: new ActualizarNegocio(negocios, reloj, auditoria),
    ubicar: new RegistrarUbicacion(negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };

describe('ActualizarNegocio', () => {
  it('el responsable actualiza solo los campos enviados (HU-06 CA-01)', async () => {
    const m = await montar();

    const vista = await m.actualizar.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      cambios: { nombre: 'Nuevo nombre', contacto: '999 000 111' },
    });

    expect(vista).toMatchObject({
      nombre: 'Nuevo nombre',
      contacto: '999 000 111',
      descripcion: 'Descripción original',
      categoria: 'Categoría original',
    });
    expect((await m.negocios.buscarPorId(m.negocioA.id))?.nombre).toBe('Nuevo nombre');
  });

  it('un campo opcional enviado vacío o null queda sin dato', async () => {
    const m = await montar();

    const vista = await m.actualizar.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      cambios: { descripcion: '', categoria: null },
    });

    expect(vista.descripcion).toBeNull();
    expect(vista.categoria).toBeNull();
    expect(vista.nombre).toBe('Negocio A');
  });

  it('el nombre vacío o null es inválido y el negocio no cambia', async () => {
    const m = await montar();

    for (const nombre of ['   ', null]) {
      await expect(
        m.actualizar.ejecutar({ actor: vendedorA, negocioId: m.negocioA.id, cambios: { nombre } }),
      ).rejects.toThrow(DatosInvalidos);
    }

    expect((await m.negocios.buscarPorId(m.negocioA.id))?.nombre).toBe('Negocio A');
  });

  it('datos inválidos no cambian nada, ni siquiera los campos válidos enviados junto a ellos', async () => {
    const m = await montar();

    await expect(
      m.actualizar.ejecutar({
        actor: vendedorA,
        negocioId: m.negocioA.id,
        cambios: { nombre: 'Válido', descripcion: 'a'.repeat(1001) },
      }),
    ).rejects.toThrow(DatosInvalidos);

    const guardado = await m.negocios.buscarPorId(m.negocioA.id);
    expect(guardado?.nombre).toBe('Negocio A');
    expect(guardado?.descripcion).toBe('Descripción original');
  });

  it('un negocio desactivado se puede editar sin cambiar su estado', async () => {
    const m = await montar();
    m.negocioA.cambiarEstado(EstadoNegocio.DESACTIVADO, m.reloj.ahora());

    const vista = await m.actualizar.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      cambios: { nombre: 'Editado' },
    });

    expect(vista).toMatchObject({ nombre: 'Editado', estado: 'DESACTIVADO' });
  });

  it('el responsable de A no puede modificar B: PERTENENCIA, evento y B intacto (HU-06 CA-03)', async () => {
    const m = await montar();

    await expect(
      m.actualizar.ejecutar({
        actor: vendedorA,
        negocioId: m.negocioB.id,
        cambios: { nombre: 'Hackeado' },
      }),
    ).rejects.toThrow(AccesoDenegado);

    expect((await m.negocios.buscarPorId(m.negocioB.id))?.nombre).toBe('Negocio B');
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe('u-a');
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'ACTUALIZAR_NEGOCIO',
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

  it('un Negocio/Vendedor que aún no tiene negocio → PERTENENCIA', async () => {
    const m = await montar();

    await expect(
      m.actualizar.ejecutar({
        actor: { usuarioId: 'u-sin-negocio', rol: Rol.NEGOCIO_VENDEDOR },
        negocioId: m.negocioA.id,
        cambios: { nombre: 'X' },
      }),
    ).rejects.toThrow(AccesoDenegado);

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

  it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
    'el rol %s → AccesoDenegado con motivo ROL',
    async (rol) => {
      const m = await montar();

      await expect(
        m.actualizar.ejecutar({
          actor: { usuarioId: 'u-a', rol },
          negocioId: m.negocioA.id,
          cambios: { nombre: 'X' },
        }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.ROL,
      });
      expect((await m.negocios.buscarPorId(m.negocioA.id))?.nombre).toBe('Negocio A');
    },
  );

  it.each(['00000000-0000-4000-8000-000000000000', 'no-es-un-uuid'])(
    'un negocio inexistente (%s) se rechaza como uno ajeno: AccesoDenegado, sin revelar existencia',
    async (id) => {
      const m = await montar();

      await expect(
        m.actualizar.ejecutar({ actor: vendedorA, negocioId: id, cambios: { nombre: 'X' } }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.PERTENENCIA,
      });
    },
  );

  it('sin actor → SesionInvalida con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(
      m.actualizar.ejecutar({
        actor: undefined,
        negocioId: m.negocioA.id,
        cambios: { nombre: 'X' },
      }),
    ).rejects.toThrow(SesionInvalida);

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });
});

describe('RegistrarUbicacion', () => {
  it('registra, modifica y elimina la ubicación (HU-06 CA-02)', async () => {
    const m = await montar();
    const entrada = { actor: vendedorA, negocioId: m.negocioA.id };

    expect(
      (await m.ubicar.ejecutar({ ...entrada, ubicacion: 'Jr. Lima 45, Ayacucho' })).ubicacion,
    ).toBe('Jr. Lima 45, Ayacucho');
    expect((await m.ubicar.ejecutar({ ...entrada, ubicacion: 'Av. Nueva 9' })).ubicacion).toBe(
      'Av. Nueva 9',
    );
    expect((await m.ubicar.ejecutar({ ...entrada, ubicacion: null })).ubicacion).toBeNull();
  });

  it('una ubicación de más de 300 caracteres se rechaza y conserva la anterior', async () => {
    const m = await montar();
    const entrada = { actor: vendedorA, negocioId: m.negocioA.id };
    await m.ubicar.ejecutar({ ...entrada, ubicacion: 'Av. Principal 123' });

    await expect(m.ubicar.ejecutar({ ...entrada, ubicacion: 'a'.repeat(301) })).rejects.toThrow(
      DatosInvalidos,
    );

    expect((await m.negocios.buscarPorId(m.negocioA.id))?.ubicacion).toBe('Av. Principal 123');
  });

  it('no cambia nada más del negocio (ni información ni estado)', async () => {
    const m = await montar();

    const vista = await m.ubicar.ejecutar({
      actor: vendedorA,
      negocioId: m.negocioA.id,
      ubicacion: 'Av. 1',
    });

    expect(vista).toMatchObject({
      nombre: 'Negocio A',
      descripcion: 'Descripción original',
      estado: 'ACTIVO',
    });
  });

  it('el responsable de A no puede ubicar el negocio de B: PERTENENCIA y B intacto', async () => {
    const m = await montar();

    await expect(
      m.ubicar.ejecutar({ actor: vendedorA, negocioId: m.negocioB.id, ubicacion: 'Av. Hackeada' }),
    ).rejects.toThrow(AccesoDenegado);

    expect((await m.negocios.buscarPorId(m.negocioB.id))?.ubicacion).toBeNull();
    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

  it('un Cliente → ROL; un negocio inexistente → AccesoDenegado; sin actor → SesionInvalida', async () => {
    const m = await montar();

    await expect(
      m.ubicar.ejecutar({
        actor: { usuarioId: 'u-a', rol: Rol.CLIENTE },
        negocioId: m.negocioA.id,
        ubicacion: 'X',
      }),
    ).rejects.toThrow(AccesoDenegado);
    await expect(
      m.ubicar.ejecutar({
        actor: vendedorA,
        negocioId: '00000000-0000-4000-8000-000000000000',
        ubicacion: 'X',
      }),
    ).rejects.toThrow(AccesoDenegado);
    await expect(
      m.ubicar.ejecutar({ actor: undefined, negocioId: m.negocioA.id, ubicacion: 'X' }),
    ).rejects.toThrow(SesionInvalida);
  });
});
