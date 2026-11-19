import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { CambiarPublicacionProducto } from '../../../../src/modules/productos/aplicacion/cambiar-publicacion-producto';
import {
  AccesoDenegado,
  DatosInvalidos,
  SesionInvalida,
} from '../../../../src/modules/productos/dominio/errores';
import { EstadoProducto } from '../../../../src/modules/productos/dominio/estado-producto';
import { Producto } from '../../../../src/modules/productos/dominio/producto';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import {
  AuditoriaEnMemoria,
  NegocioDelActorFijo,
  ProductoRepositorioMemoria,
} from '../soporte/dobles';

// HU-12 · RF-17 · FR-007, FR-010, FR-012, FR-014 · D-1, D-2
async function montar() {
  const reloj = new RelojSimulado();
  const productos = new ProductoRepositorioMemoria();
  const auditoria = new AuditoriaEnMemoria();
  const negocios = new NegocioDelActorFijo({ 'u-a': 'n-a', 'u-b': 'n-b' });
  const crear = async (negocioId: string, extra: Record<string, unknown> = {}) => {
    const producto = Producto.registrar({
      negocioId,
      nombre: 'Pan',
      precio: '5',
      ahora: reloj.ahora(),
      ...extra,
    });
    await productos.guardar(producto);
    return producto;
  };
  const productoA = await crear('n-a');
  const productoB = await crear('n-b');
  return {
    reloj,
    productos,
    auditoria,
    crear,
    productoA,
    productoB,
    caso: new CambiarPublicacionProducto(productos, negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };

describe('CambiarPublicacionProducto', () => {
  it('publica un producto con precio y lo despublica (HU-12 CA-01)', async () => {
    const m = await montar();

    const publicado = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      publicado: true,
    });
    expect(publicado.publicado).toBe(true);
    expect(m.productoA.publicado).toBe(true);

    const despublicado = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      publicado: false,
    });
    expect(despublicado.publicado).toBe(false);
  });

  it('publicar un producto sin precio → DatosInvalidos con el campo precio y sigue no publicado (D-2)', async () => {
    const m = await montar();
    const sinPrecio = await m.crear('n-a', { precio: undefined });

    await expect(
      m.caso.ejecutar({ actor: vendedorA, productoId: sinPrecio.id, publicado: true }),
    ).rejects.toMatchObject({ campos: { precio: expect.any(String) } });

    expect(sinPrecio.publicado).toBe(false);
  });

  it('pedir la publicación que ya tiene no cambia nada ni falla', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      publicado: false,
    });

    expect(vista.publicado).toBe(false);
    expect(m.productoA.actualizadoEn).toEqual(m.reloj.ahora());
    expect(m.auditoria.eventos).toHaveLength(0);
  });

  it('un producto desactivado se publica y queda publicado y desactivado a la vez (D-1)', async () => {
    const m = await montar();
    m.productoA.cambiarEstado('DESACTIVADO', m.reloj.ahora());

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      publicado: true,
    });

    expect(vista).toMatchObject({ publicado: true, estado: 'DESACTIVADO' });
  });

  it('publicar no cambia la actividad, la información ni el precio (FR-012)', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      publicado: true,
    });

    expect(vista).toMatchObject({ estado: 'ACTIVO', nombre: 'Pan', precio: '5.00' });
  });

  it('con una lectura desactualizada persiste igualmente la publicación pedida', async () => {
    const m = await montar();
    m.productoA.cambiarPublicacion(true, m.reloj.ahora()); // otro cambio ya lo publicó
    const obsoleto = Producto.reconstruir({
      id: m.productoA.id,
      negocioId: m.productoA.negocioId,
      nombre: m.productoA.nombre,
      descripcion: m.productoA.descripcion,
      categoria: m.productoA.categoria,
      precio: m.productoA.precio,
      estado: m.productoA.estado,
      publicado: false,
      creadoEn: m.productoA.creadoEn,
      actualizadoEn: m.productoA.creadoEn,
    });
    const leer = m.productos.buscarPorId.bind(m.productos);
    let primera = true;
    m.productos.buscarPorId = async (id: string) => {
      if (primera && id === m.productoA.id) {
        primera = false;
        return obsoleto;
      }
      return leer(id);
    };

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      publicado: true,
    });

    expect((await leer(m.productoA.id))?.publicado).toBe(true);
    expect(vista.publicado).toBe(true);
  });

  it('el responsable de A no puede publicar ni despublicar el producto de B: PERTENENCIA, evento y B intacto', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: vendedorA, productoId: m.productoB.id, publicado: true }),
    ).rejects.toThrow(AccesoDenegado);
    await expect(
      m.caso.ejecutar({ actor: vendedorA, productoId: m.productoB.id, publicado: false }),
    ).rejects.toThrow(AccesoDenegado);

    expect(m.productoB.publicado).toBe(false);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(2);
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CAMBIAR_PUBLICACION_PRODUCTO',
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
          productoId: m.productoA.id,
          publicado: true,
        }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.ROL,
      });
      expect(m.productoA.publicado).toBe(false);
    },
  );

  it('un producto inexistente se rechaza como uno ajeno (AccesoDenegado)', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({
        actor: vendedorA,
        productoId: '00000000-0000-4000-8000-000000000000',
        publicado: true,
      }),
    ).rejects.toThrow(AccesoDenegado);
  });

  it('sin actor → SesionInvalida con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: undefined, productoId: m.productoA.id, publicado: true }),
    ).rejects.toThrow(SesionInvalida);

    expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
      motivo: MotivoRechazo.SIN_SESION,
    });
  });

  it.each(['true', 1, null, undefined])(
    'un valor no booleano (%p) → DatosInvalidos y sin cambios',
    async (publicado) => {
      const m = await montar();

      await expect(
        m.caso.ejecutar({ actor: vendedorA, productoId: m.productoA.id, publicado }),
      ).rejects.toThrow(DatosInvalidos);

      expect(m.productoA.publicado).toBe(false);
      expect(m.productoA.estado).toBe(EstadoProducto.ACTIVO);
    },
  );
});
