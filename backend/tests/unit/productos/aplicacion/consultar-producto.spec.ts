import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { ConsultarProducto } from '../../../../src/modules/productos/aplicacion/consultar-producto';
import { AccesoDenegado, SesionInvalida } from '../../../../src/modules/productos/dominio/errores';
import { Producto } from '../../../../src/modules/productos/dominio/producto';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import {
  AuditoriaEnMemoria,
  NegocioDelActorFijo,
  ProductoRepositorioMemoria,
} from '../soporte/dobles';

// A-8 · FR-013 · FR-018 · A-9
async function montar() {
  const reloj = new RelojSimulado();
  const productos = new ProductoRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const negocios = new NegocioDelActorFijo({ 'u-a': 'n-a', 'u-b': 'n-b' });
  const crear = async (negocioId: string, extra: Record<string, unknown> = {}) => {
    const producto = Producto.registrar({
      negocioId,
      nombre: 'Pan',
      ahora: reloj.ahora(),
      ...extra,
    });
    await productos.guardar(producto);
    return producto;
  };
  return {
    reloj,
    productos,
    auditoria,
    crear,
    caso: new ConsultarProducto(productos, negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };

describe('ConsultarProducto', () => {
  it('el responsable consulta su producto con todos sus datos y estados', async () => {
    const m = await montar();
    const producto = await m.crear('n-a', { precio: '5', categoria: 'HOGAR' });

    const vista = await m.caso.ejecutar({ actor: vendedorA, productoId: producto.id });

    expect(vista).toEqual(producto.vista());
    expect(vista).toMatchObject({ negocioId: 'n-a', precio: '5.00', publicado: false });
  });

  it('también consulta un producto desactivado y no publicado', async () => {
    const m = await montar();
    const producto = await m.crear('n-a');
    producto.cambiarEstado('DESACTIVADO', m.reloj.ahora());

    const vista = await m.caso.ejecutar({ actor: vendedorA, productoId: producto.id });

    expect(vista).toMatchObject({ estado: 'DESACTIVADO', publicado: false });
  });

  it('la vista nunca incluye al responsable', async () => {
    const m = await montar();
    const producto = await m.crear('n-a');

    const vista = await m.caso.ejecutar({ actor: vendedorA, productoId: producto.id });

    expect(JSON.stringify(vista)).not.toContain('u-a');
  });

  it('un producto de otro negocio → AccesoDenegado con motivo PERTENENCIA y evento', async () => {
    const m = await montar();
    const ajeno = await m.crear('n-b');

    await expect(m.caso.ejecutar({ actor: vendedorA, productoId: ajeno.id })).rejects.toThrow(
      AccesoDenegado,
    );

    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe('u-a');
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CONSULTAR_PRODUCTO',
      motivo: MotivoRechazo.PERTENENCIA,
    });
  });

  it.each(['00000000-0000-4000-8000-000000000000', 'no-es-un-uuid', ''])(
    'un producto inexistente o con identificador inválido (%p) se rechaza como uno ajeno',
    async (productoId) => {
      const m = await montar();

      await expect(m.caso.ejecutar({ actor: vendedorA, productoId })).rejects.toThrow(
        AccesoDenegado,
      );

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.PERTENENCIA,
      });
    },
  );

  it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
    'el rol %s → AccesoDenegado con motivo ROL',
    async (rol) => {
      const m = await montar();
      const producto = await m.crear('n-a');

      await expect(
        m.caso.ejecutar({ actor: { usuarioId: 'u-a', rol }, productoId: producto.id }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.ROL,
      });
    },
  );

  it('sin actor → SesionInvalida con motivo SIN_SESION', async () => {
    const m = await montar();
    const producto = await m.crear('n-a');

    await expect(m.caso.ejecutar({ actor: undefined, productoId: producto.id })).rejects.toThrow(
      SesionInvalida,
    );

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });
});
