import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { RegistrarNegocio } from '../../../../src/modules/negocios/aplicacion/registrar-negocio';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
  UsuarioYaTieneNegocio,
} from '../../../../src/modules/negocios/dominio/errores';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { AuditoriaEnMemoria, NegocioRepositorioMemoria } from '../soporte/dobles';

// HU-05 · RF-06 · FR-001 a FR-005, FR-014, FR-015
function montar() {
  const reloj = new RelojSimulado();
  const negocios = new NegocioRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  return { reloj, negocios, auditoria, caso: new RegistrarNegocio(negocios, reloj, auditoria) };
}

const vendedor = { usuarioId: 'u-vendedor', rol: Rol.NEGOCIO_VENDEDOR };
const DATOS = { nombre: 'Panadería Don Pepe', descripcion: 'Pan fresco', categoria: 'Alimentos' };

describe('RegistrarNegocio', () => {
  it('un Negocio/Vendedor crea su negocio ACTIVO, asociado a su usuario (HU-05 CA-01 y CA-02)', async () => {
    const m = montar();

    const vista = await m.caso.ejecutar({ actor: vendedor, datos: DATOS });

    expect(vista).toMatchObject({
      id: expect.any(String),
      nombre: 'Panadería Don Pepe',
      descripcion: 'Pan fresco',
      categoria: 'Alimentos',
      ubicacion: null,
      estado: 'ACTIVO',
    });
    const guardado = await m.negocios.buscarPorResponsable('u-vendedor');
    expect(guardado?.id).toBe(vista.id);
  });

  it('la vista devuelta no incluye al responsable', async () => {
    const m = montar();

    const vista = await m.caso.ejecutar({ actor: vendedor, datos: DATOS });

    expect(JSON.stringify(vista)).not.toContain('u-vendedor');
  });

  it('un segundo negocio del mismo usuario → UsuarioYaTieneNegocio y el primero no cambia', async () => {
    const m = montar();
    const primero = await m.caso.ejecutar({ actor: vendedor, datos: DATOS });

    await expect(
      m.caso.ejecutar({ actor: vendedor, datos: { nombre: 'Otro negocio' } }),
    ).rejects.toThrow(UsuarioYaTieneNegocio);

    expect(m.negocios.negocios.size).toBe(1);
    expect((await m.negocios.buscarPorId(primero.id))?.nombre).toBe('Panadería Don Pepe');
  });

  it('dos usuarios pueden registrar negocios con el mismo nombre', async () => {
    const m = montar();
    await m.caso.ejecutar({ actor: vendedor, datos: DATOS });

    await m.caso.ejecutar({ actor: { usuarioId: 'u-2', rol: Rol.NEGOCIO_VENDEDOR }, datos: DATOS });

    expect(m.negocios.negocios.size).toBe(2);
  });

  it('datos inválidos → DatosInvalidos y no se crea nada', async () => {
    const m = montar();

    await expect(
      m.caso.ejecutar({ actor: vendedor, datos: { nombre: '   ', descripcion: 'a'.repeat(1001) } }),
    ).rejects.toThrow(DatosInvalidos);

    expect(m.negocios.negocios.size).toBe(0);
  });

  it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
    'el rol %s → AccesoDenegado con motivo ROL y evento ACCESO_RECHAZADO',
    async (rol) => {
      const m = montar();

      await expect(
        m.caso.ejecutar({ actor: { usuarioId: 'u-x', rol }, datos: DATOS }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.negocios.negocios.size).toBe(0);
      const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
      expect(eventos).toHaveLength(1);
      expect(eventos[0].usuarioId).toBe('u-x');
      expect(eventos[0].detalle).toMatchObject({
        operacion: 'REGISTRAR_NEGOCIO',
        motivo: MotivoRechazo.ROL,
      });
      expect(eventos[0].ocurridoEn).toEqual(m.reloj.ahora());
    },
  );

  it('sin actor → SesionInvalida y evento con motivo SIN_SESION sin usuario', async () => {
    const m = montar();

    await expect(m.caso.ejecutar({ actor: undefined, datos: DATOS })).rejects.toThrow(
      SesionInvalida,
    );

    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBeNull();
    expect(eventos[0].detalle).toMatchObject({ motivo: MotivoRechazo.SIN_SESION });
  });
});
