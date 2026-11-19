import { MotivoRechazo, Rol, TipoEventoSeguridad } from '../../../../src/modules/usuarios';
import { CambiarEstadoProducto } from '../../../../src/modules/productos/aplicacion/cambiar-estado-producto';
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

// HU-11 · RF-13 · FR-006, FR-009, FR-012, FR-014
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
    productoA,
    productoB,
    caso: new CambiarEstadoProducto(productos, negocios, reloj, auditoria),
  };
}

const vendedorA = { usuarioId: 'u-a', rol: Rol.NEGOCIO_VENDEDOR };

describe('CambiarEstadoProducto', () => {
  it('desactiva y reactiva el producto propio y el estado queda en la vista (HU-11 CA-01)', async () => {
    const m = await montar();

    const desactivado = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      estado: 'DESACTIVADO',
    });
    expect(desactivado.estado).toBe('DESACTIVADO');
    expect(m.productoA.estado).toBe(EstadoProducto.DESACTIVADO);

    const activado = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      estado: 'ACTIVO',
    });
    expect(activado.estado).toBe('ACTIVO');
  });

  it('pedir el estado que ya tiene no cambia nada ni falla', async () => {
    const m = await montar();

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      estado: 'ACTIVO',
    });

    expect(vista.estado).toBe('ACTIVO');
    expect(m.productoA.actualizadoEn).toEqual(m.reloj.ahora());
    expect(m.auditoria.eventos).toHaveLength(0);
  });

  it('cambiar la actividad no altera la publicación, la información ni el precio (FR-012)', async () => {
    const m = await montar();
    m.productoA.cambiarPublicacion(true, m.reloj.ahora());

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      estado: 'DESACTIVADO',
    });

    expect(vista).toMatchObject({ publicado: true, nombre: 'Pan', precio: '5.00' });
  });

  it('con una lectura desactualizada persiste igualmente el estado pedido y responde lo persistido', async () => {
    const m = await montar();
    m.productoA.cambiarEstado(EstadoProducto.DESACTIVADO, m.reloj.ahora()); // otro cambio ya lo desactivó
    const obsoleto = Producto.reconstruir({
      id: m.productoA.id,
      negocioId: m.productoA.negocioId,
      nombre: m.productoA.nombre,
      descripcion: m.productoA.descripcion,
      categoria: m.productoA.categoria,
      precio: m.productoA.precio,
      estado: EstadoProducto.ACTIVO,
      publicado: m.productoA.publicado,
      creadoEn: m.productoA.creadoEn,
      actualizadoEn: m.productoA.creadoEn,
    });
    const leer = m.productos.buscarPorId.bind(m.productos);
    let primera = true;
    m.productos.buscarPorId = async (id: string) => {
      if (primera && id === m.productoA.id) {
        primera = false;
        return obsoleto; // la primera lectura devuelve el estado anterior
      }
      return leer(id);
    };

    const vista = await m.caso.ejecutar({
      actor: vendedorA,
      productoId: m.productoA.id,
      estado: 'ACTIVO',
    });

    expect((await leer(m.productoA.id))?.estado).toBe(EstadoProducto.ACTIVO);
    expect(vista.estado).toBe('ACTIVO');
  });

  it('el responsable de A no puede cambiar el estado del producto de B: PERTENENCIA, evento y B intacto', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: vendedorA, productoId: m.productoB.id, estado: 'DESACTIVADO' }),
    ).rejects.toThrow(AccesoDenegado);

    expect(m.productoB.estado).toBe(EstadoProducto.ACTIVO);
    const eventos = m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].usuarioId).toBe('u-a');
    expect(eventos[0].detalle).toMatchObject({
      operacion: 'CAMBIAR_ESTADO_PRODUCTO',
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
          estado: 'DESACTIVADO',
        }),
      ).rejects.toThrow(AccesoDenegado);

      expect(m.auditoria.deTipo(TipoEventoSeguridad.ACCESO_RECHAZADO)[0].detalle).toMatchObject({
        motivo: MotivoRechazo.ROL,
      });
      expect(m.productoA.estado).toBe(EstadoProducto.ACTIVO);
    },
  );

  it('un producto inexistente se rechaza como uno ajeno (AccesoDenegado)', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({
        actor: vendedorA,
        productoId: '00000000-0000-4000-8000-000000000000',
        estado: 'DESACTIVADO',
      }),
    ).rejects.toThrow(AccesoDenegado);
  });

  it('sin actor → SesionInvalida con motivo SIN_SESION', async () => {
    const m = await montar();

    await expect(
      m.caso.ejecutar({ actor: undefined, productoId: m.productoA.id, estado: 'DESACTIVADO' }),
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
        m.caso.ejecutar({ actor: vendedorA, productoId: m.productoA.id, estado }),
      ).rejects.toThrow(DatosInvalidos);

      expect(m.productoA.estado).toBe(EstadoProducto.ACTIVO);
    },
  );
});
