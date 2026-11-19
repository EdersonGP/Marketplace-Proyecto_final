import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { RegistrarProducto } from '../../../../src/modules/productos/aplicacion/registrar-producto';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/productos/dominio/errores';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import {
  AuditoriaEnMemoria,
  NegocioDelActorFijo,
  ProductoRepositorioMemoria,
} from '../soporte/dobles';

// HU-09 · RF-11, RF-15, RF-16 · FR-001 a FR-007, FR-015, FR-016
function montar() {
  const reloj = new RelojSimulado();
  const productos = new ProductoRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const negocios = new NegocioDelActorFijo({ 'u-a': 'n-a', 'u-b': 'n-b' });
  return {
    reloj,
    productos,
    auditoria,
    caso: new RegistrarProducto(productos, negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };
const DATOS = {
  nombre: 'Pan integral',
  descripcion: 'Pan de masa madre',
  categoria: 'ALIMENTOS',
  precio: '12.50',
};

describe('RegistrarProducto', () => {
  it('crea el producto ACTIVO, no publicado y asociado al negocio del actor (HU-09 CA-01 a CA-03)', async () => {
    const m = montar();

    const vista = await m.caso.ejecutar({ actor: vendedorA, datos: DATOS });

    expect(vista).toEqual({
      id: expect.any(String),
      negocioId: 'n-a',
      nombre: 'Pan integral',
      descripcion: 'Pan de masa madre',
      categoria: 'ALIMENTOS',
      precio: '12.50',
      estado: 'ACTIVO',
      publicado: false,
    });
    expect(m.productos.productos.get(vista.id)?.negocioId).toBe('n-a');
  });

  it('con solo el nombre crea el producto sin precio, descripción ni categoría (D-2)', async () => {
    const m = montar();

    const vista = await m.caso.ejecutar({ actor: vendedorA, datos: { nombre: 'Pan' } });

    expect(vista).toMatchObject({ precio: null, descripcion: null, categoria: null });
  });

  it('la vista no incluye al responsable (FR-018)', async () => {
    const m = montar();

    const vista = await m.caso.ejecutar({ actor: vendedorA, datos: DATOS });

    expect(JSON.stringify(vista)).not.toContain('u-a');
  });

  it('dos productos con el mismo nombre se crean (A-3)', async () => {
    const m = montar();

    await m.caso.ejecutar({ actor: vendedorA, datos: DATOS });
    await m.caso.ejecutar({ actor: vendedorA, datos: DATOS });

    expect(m.productos.productos.size).toBe(2);
  });

  it.each([
    { nombre: '   ' },
    { nombre: 'Pan', categoria: 'COMIDA_RAPIDA' },
    { nombre: 'Pan', precio: '0' },
    { nombre: 'Pan', descripcion: 'a'.repeat(1001) },
  ])('datos inválidos (%j) → DatosInvalidos y no se crea nada', async (datos) => {
    const m = montar();

    await expect(m.caso.ejecutar({ actor: vendedorA, datos })).rejects.toThrow(DatosInvalidos);

    expect(m.productos.productos.size).toBe(0);
  });

  it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
    'el rol %s → AccesoDenegado con motivo ROL y evento ACCESO_RECHAZADO',
    async (rol) => {
      const m = montar();

      await expect(
        m.caso.ejecutar({ actor: { usuarioId: 'u-a', rol }, datos: DATOS }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.productos.productos.size).toBe(0);
      const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
      expect(eventos).toHaveLength(1);
      expect(eventos[0].usuarioId).toBe('u-a');
      expect(eventos[0].detalle).toMatchObject({
        operacion: 'REGISTRAR_PRODUCTO',
        motivo: MotivoRechazo.ROL,
      });
      expect(eventos[0].ocurridoEn).toEqual(m.reloj.ahora());
    },
  );

  it('un Negocio/Vendedor sin negocio → AccesoDenegado con motivo PERTENENCIA (A-10)', async () => {
    const m = montar();

    await expect(
      m.caso.ejecutar({
        actor: { usuarioId: 'u-sin-negocio', rol: Rol.NEGOCIO_VENDEDOR },
        datos: DATOS,
      }),
    ).rejects.toThrow(AccesoDenegado);

    expect(m.productos.productos.size).toBe(0);
    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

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
