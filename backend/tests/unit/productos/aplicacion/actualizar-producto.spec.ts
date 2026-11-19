import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { ActualizarProducto } from '../../../../src/modules/productos/aplicacion/actualizar-producto';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/productos/dominio/errores';
import { Producto } from '../../../../src/modules/productos/dominio/producto';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import {
  AuditoriaEnMemoria,
  NegocioDelActorFijo,
  ProductoRepositorioMemoria,
} from '../soporte/dobles';

// HU-10 · RF-12, RF-14, RF-15 · FR-003 a FR-005, FR-008, FR-012, FR-014
async function montar() {
  const reloj = new RelojSimulado();
  const productos = new ProductoRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const negocios = new NegocioDelActorFijo({ 'u-a': 'n-a', 'u-b': 'n-b' });
  const crear = async (negocioId: string, extra: Record<string, unknown> = {}) => {
    const producto = Producto.registrar({
      negocioId,
      nombre: 'Pan integral',
      descripcion: 'Masa madre',
      categoria: 'ALIMENTOS',
      ahora: reloj.ahora(),
      ...extra,
    });
    await productos.guardar(producto);
    return producto;
  };
  const productoA = await crear('n-a', { precio: '5' });
  const productoB = await crear('n-b', { precio: '7' });
  return {
    reloj,
    productos,
    auditoria,
    productoA,
    productoB,
    crear,
    caso: new ActualizarProducto(productos, negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };

describe('ActualizarProducto', () => {
  it('el responsable actualiza solo los campos enviados (HU-10 CA-01 y CA-02)', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      cambios: { nombre: 'Pan de centeno', precio: '8.25' },
    });

    expect(vista).toMatchObject({
      nombre: 'Pan de centeno',
      precio: '8.25',
      descripcion: 'Masa madre',
      categoria: 'ALIMENTOS',
    });
  });

  it('cambia y quita la categoría; quita el precio de un producto no publicado', async () => {
    const m = await montar();

    const cambiada = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      cambios: { categoria: 'HOGAR' },
    });
    expect(cambiada.categoria).toBe('HOGAR');

    const sinDatos = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      cambios: { categoria: null, precio: null, descripcion: '' },
    });
    expect(sinDatos).toMatchObject({ categoria: null, precio: null, descripcion: null });
  });

  it.each([
    { nombre: '  ' },
    { categoria: 'TECNOLOGIA' },
    { precio: '-3' },
    { precio: '1.999' },
    { nombre: 'Nuevo', precio: 'abc' },
  ])('un dato inválido (%j) → DatosInvalidos y el producto no cambia', async (cambios) => {
    const m = await montar();
    const antes = m.productoA.vista();

    await expect(
      m.caso.ejecutar({ actor: vendedorA, productoId: m.productoA.id, cambios }),
    ).rejects.toThrow(DatosInvalidos);

    expect(m.productoA.vista()).toEqual(antes);
  });

  it('no se puede quitar el precio a un producto publicado (D-2)', async () => {
    const m = await montar();
    m.productoA.cambiarPublicacion(true, m.reloj.ahora());

    await expect(
      m.caso.ejecutar({ actor: vendedorA, productoId: m.productoA.id, cambios: { precio: null } }),
    ).rejects.toThrow(DatosInvalidos);

    expect(m.productoA.precio?.aTexto()).toBe('5.00');
  });

  it('un producto desactivado o publicado se edita sin cambiar sus estados (FR-012)', async () => {
    const m = await montar();
    m.productoA.cambiarEstado('DESACTIVADO', m.reloj.ahora());
    m.productoA.cambiarPublicacion(true, m.reloj.ahora());

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      cambios: { nombre: 'Editado' },
    });

    expect(vista).toMatchObject({ nombre: 'Editado', estado: 'DESACTIVADO', publicado: true });
  });

  it('el responsable de A no puede actualizar el producto de B: PERTENENCIA, evento y B intacto (HU-10 CA-03)', async () => {
    const m = await montar();
    const antes = m.productoB.vista();

    await expect(
      m.caso.ejecutar({
        actor: vendedorA,
        productoId: m.productoB.id,
        cambios: { nombre: 'Robado', precio: '1' },
      }),
    ).rejects.toThrow(AccesoDenegado);

    expect(m.productoB.vista()).toEqual(antes);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe('u-a');
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'ACTUALIZAR_PRODUCTO',
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

  it.each(['00000000-0000-4000-8000-000000000000', 'no-es-un-uuid'])(
    'un producto inexistente o con identificador inválido (%p) se rechaza como uno ajeno',
    async (productoId) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({ actor: vendedorA, productoId, cambios: { nombre: 'X' } }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.PERTENENCIA,
      });
    },
  );

  it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
    'el rol %s → AccesoDenegado con motivo ROL',
    async (rol) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({
          actor: { usuarioId: 'u-a', rol },
          productoId: m.productoA.id,
          cambios: { nombre: 'X' },
        }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.ROL,
      });
      expect(m.productoA.nombre).toBe('Pan integral');
    },
  );

  it('un Negocio/Vendedor sin negocio propio → PERTENENCIA', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({
        actor: { usuarioId: 'u-sin-negocio', rol: Rol.NEGOCIO_VENDEDOR },
        productoId: m.productoA.id,
        cambios: { nombre: 'X' },
      }),
    ).rejects.toThrow(AccesoDenegado);
  });

  it('sin actor → SesionInvalida con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: undefined, productoId: m.productoA.id, cambios: { nombre: 'X' } }),
    ).rejects.toThrow(SesionInvalida);

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });
});
