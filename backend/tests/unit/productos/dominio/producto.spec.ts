import { CATEGORIAS_PRODUCTO } from '../../../../src/modules/productos/dominio/categoria-producto';
import { DatosInvalidos } from '../../../../src/modules/productos/dominio/errores';
import { EstadoProducto } from '../../../../src/modules/productos/dominio/estado-producto';
import { Producto } from '../../../../src/modules/productos/dominio/producto';

// HU-09 a HU-12 · RF-11 a RF-17 · FR-002 a FR-012
const AHORA = new Date('2026-01-01T12:00:00.000Z');
const DESPUES = new Date('2026-01-02T12:00:00.000Z');

const registrar = (extra: Record<string, unknown> = {}) =>
  Producto.registrar({ negocioId: 'n-1', nombre: 'Pan integral', ahora: AHORA, ...extra });

function camposInvalidos(accion: () => unknown): string[] {
  try {
    accion();
  } catch (error) {
    if (error instanceof DatosInvalidos) return Object.keys(error.campos);
    throw error;
  }
  throw new Error('Se esperaba DatosInvalidos');
}

describe('Producto: registro', () => {
  it('nace ACTIVO, no publicado y asociado al negocio, solo con el nombre (HU-09 CA-01, A-5, D-2)', () => {
    const producto = registrar();

    expect(producto.negocioId).toBe('n-1');
    expect(producto.nombre).toBe('Pan integral');
    expect(producto.estado).toBe(EstadoProducto.ACTIVO);
    expect(producto.publicado).toBe(false);
    expect(producto.precio).toBeNull();
    expect(producto.descripcion).toBeNull();
    expect(producto.categoria).toBeNull();
    expect(producto.creadoEn).toEqual(AHORA);
    expect(producto.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('guarda descripción, categoría y precio (HU-09 CA-02 y CA-03, RF-14)', () => {
    const producto = registrar({
      descripcion: 'Masa madre',
      categoria: 'ALIMENTOS',
      precio: '12.5',
    });

    expect(producto.descripcion).toBe('Masa madre');
    expect(producto.categoria).toBe('ALIMENTOS');
    expect(producto.precio?.aTexto()).toBe('12.50');
  });

  it('recorta espacios y trata los textos opcionales vacíos como sin dato', () => {
    const producto = registrar({
      nombre: '  Pan  ',
      descripcion: '   ',
      categoria: '',
      precio: null,
    });

    expect(producto.nombre).toBe('Pan');
    expect(producto.descripcion).toBeNull();
    expect(producto.categoria).toBeNull();
    expect(producto.precio).toBeNull();
  });

  it('acepta el nombre en el límite de 120 caracteres y la descripción de 1000', () => {
    expect(() =>
      registrar({ nombre: 'a'.repeat(120), descripcion: 'b'.repeat(1000) }),
    ).not.toThrow();
  });

  it.each([
    [{ nombre: '' }, ['nombre']],
    [{ nombre: '   ' }, ['nombre']],
    [{ nombre: 5 }, ['nombre']],
    [{ nombre: undefined }, ['nombre']],
    [{ nombre: 'a'.repeat(121) }, ['nombre']],
    [{ descripcion: 'b'.repeat(1001) }, ['descripcion']],
    [{ descripcion: 7 }, ['descripcion']],
    [{ categoria: 'COMIDA_RAPIDA' }, ['categoria']],
    [{ categoria: 'alimentos' }, ['categoria']],
    [{ precio: '0' }, ['precio']],
    [{ precio: '1.234' }, ['precio']],
    [{ precio: 12.5 }, ['precio']],
    [{ nombre: '', precio: 'abc', categoria: 'X' }, ['nombre', 'categoria', 'precio']],
  ])('rechaza %j indicando los campos %j', (extra, campos) => {
    expect(camposInvalidos(() => registrar(extra)).sort()).toEqual([...campos].sort());
  });

  it.each(CATEGORIAS_PRODUCTO)('acepta la categoría predefinida %s (D-3)', (categoria) => {
    expect(registrar({ categoria }).categoria).toBe(categoria);
  });

  it('la lista de categorías es la aceptada por el usuario', () => {
    expect([...CATEGORIAS_PRODUCTO]).toEqual([
      'ALIMENTOS',
      'BEBIDAS',
      'ROPA_Y_CALZADO',
      'ELECTRONICA',
      'HOGAR',
      'SALUD_Y_BELLEZA',
      'LIBROS_Y_PAPELERIA',
      'JUGUETES',
      'MASCOTAS',
      'OTROS',
    ]);
  });
});

describe('Producto: actualización parcial (RF-12, RF-14, RF-15)', () => {
  it('modifica solo los campos enviados y devuelve lo que cambió', () => {
    const producto = registrar({ descripcion: 'Masa madre', categoria: 'ALIMENTOS' });

    const cambios = producto.actualizar({ nombre: 'Pan de centeno', precio: '8.00' }, DESPUES);

    expect(producto.nombre).toBe('Pan de centeno');
    expect(producto.descripcion).toBe('Masa madre');
    expect(producto.categoria).toBe('ALIMENTOS');
    expect(producto.precio?.aTexto()).toBe('8.00');
    expect(Object.keys(cambios).sort()).toEqual(['nombre', 'precio']);
    expect(producto.actualizadoEn).toEqual(DESPUES);
  });

  it('un campo opcional enviado vacío o nulo queda sin dato; el precio nulo lo quita', () => {
    const producto = registrar({ descripcion: 'x', categoria: 'HOGAR', precio: '5' });

    producto.actualizar({ descripcion: '', categoria: null, precio: null }, DESPUES);

    expect(producto.descripcion).toBeNull();
    expect(producto.categoria).toBeNull();
    expect(producto.precio).toBeNull();
  });

  it('un dato inválido no cambia nada, ni los campos válidos enviados con él', () => {
    const producto = registrar({ precio: '5' });

    expect(
      camposInvalidos(() => producto.actualizar({ nombre: 'Nuevo', precio: '0' }, DESPUES)),
    ).toEqual(['precio']);

    expect(producto.nombre).toBe('Pan integral');
    expect(producto.precio?.aTexto()).toBe('5.00');
    expect(producto.actualizadoEn).toEqual(AHORA);
  });

  it('el nombre no puede quedar vacío', () => {
    const producto = registrar();

    expect(camposInvalidos(() => producto.actualizar({ nombre: '  ' }, DESPUES))).toEqual([
      'nombre',
    ]);
    expect(camposInvalidos(() => producto.actualizar({ nombre: null }, DESPUES))).toEqual([
      'nombre',
    ]);
  });

  it('sin campos no cambia nada ni la fecha de actualización', () => {
    const producto = registrar();

    expect(producto.actualizar({}, DESPUES)).toEqual({});
    expect(producto.actualizadoEn).toEqual(AHORA);
  });

  it('una categoría fuera de la lista se rechaza y conserva la anterior', () => {
    const producto = registrar({ categoria: 'HOGAR' });

    expect(
      camposInvalidos(() => producto.actualizar({ categoria: 'TECNOLOGIA' }, DESPUES)),
    ).toEqual(['categoria']);
    expect(producto.categoria).toBe('HOGAR');
  });

  it('no se puede quitar el precio a un producto publicado (D-2)', () => {
    const producto = registrar({ precio: '5' });
    producto.cambiarPublicacion(true, DESPUES);

    expect(camposInvalidos(() => producto.actualizar({ precio: null }, DESPUES))).toEqual([
      'precio',
    ]);
    expect(producto.precio?.aTexto()).toBe('5.00');
  });

  it('sí se puede cambiar el precio de un producto publicado', () => {
    const producto = registrar({ precio: '5' });
    producto.cambiarPublicacion(true, DESPUES);

    producto.actualizar({ precio: '6.50' }, DESPUES);

    expect(producto.precio?.aTexto()).toBe('6.50');
    expect(producto.publicado).toBe(true);
  });

  it('actualizar no cambia la actividad ni la publicación (FR-012)', () => {
    const producto = registrar({ precio: '5' });
    producto.cambiarEstado('DESACTIVADO', AHORA);
    producto.cambiarPublicacion(true, AHORA);

    producto.actualizar({ nombre: 'Otro', precio: '9' }, DESPUES);

    expect(producto.estado).toBe(EstadoProducto.DESACTIVADO);
    expect(producto.publicado).toBe(true);
  });
});

describe('Producto: actividad (RF-13)', () => {
  it('desactiva y reactiva', () => {
    const producto = registrar();

    expect(producto.cambiarEstado('DESACTIVADO', DESPUES)).toEqual({ estado: 'DESACTIVADO' });
    expect(producto.estado).toBe(EstadoProducto.DESACTIVADO);
    producto.cambiarEstado('ACTIVO', DESPUES);
    expect(producto.estado).toBe(EstadoProducto.ACTIVO);
  });

  it('pedir el estado que ya tiene no cambia nada ni la fecha', () => {
    const producto = registrar();

    expect(producto.cambiarEstado('ACTIVO', DESPUES)).toEqual({});
    expect(producto.actualizadoEn).toEqual(AHORA);
  });

  it.each(['SUSPENDIDO', '', null, 1, undefined])('rechaza el valor %p', (valor) => {
    const producto = registrar();

    expect(camposInvalidos(() => producto.cambiarEstado(valor, DESPUES))).toEqual(['estado']);
  });

  it('no cambia la publicación, la información ni el precio (FR-012)', () => {
    const producto = registrar({ precio: '5' });
    producto.cambiarPublicacion(true, AHORA);

    producto.cambiarEstado('DESACTIVADO', DESPUES);

    expect(producto.publicado).toBe(true);
    expect(producto.nombre).toBe('Pan integral');
    expect(producto.precio?.aTexto()).toBe('5.00');
  });
});

describe('Producto: publicación (RF-17, D-1, D-2)', () => {
  it('publica un producto con precio y lo despublica', () => {
    const producto = registrar({ precio: '5' });

    expect(producto.cambiarPublicacion(true, DESPUES)).toEqual({ publicado: true });
    expect(producto.publicado).toBe(true);
    expect(producto.cambiarPublicacion(false, DESPUES)).toEqual({ publicado: false });
    expect(producto.publicado).toBe(false);
  });

  it('no se publica sin precio', () => {
    const producto = registrar();

    expect(camposInvalidos(() => producto.cambiarPublicacion(true, DESPUES))).toEqual(['precio']);
    expect(producto.publicado).toBe(false);
  });

  it('pedir la publicación que ya tiene no cambia nada', () => {
    const producto = registrar({ precio: '5' });
    producto.cambiarPublicacion(true, AHORA);

    expect(producto.cambiarPublicacion(true, DESPUES)).toEqual({});
    expect(producto.actualizadoEn).toEqual(AHORA);
    expect(registrar().cambiarPublicacion(false, DESPUES)).toEqual({});
  });

  it.each(['true', 1, null, undefined])('rechaza el valor no booleano %p', (valor) => {
    expect(
      camposInvalidos(() => registrar({ precio: '5' }).cambiarPublicacion(valor, DESPUES)),
    ).toEqual(['publicado']);
  });

  it('la actividad y la publicación son independientes: un producto desactivado se publica', () => {
    const producto = registrar({ precio: '5' });
    producto.cambiarEstado('DESACTIVADO', AHORA);

    producto.cambiarPublicacion(true, DESPUES);

    expect(producto.estado).toBe(EstadoProducto.DESACTIVADO);
    expect(producto.publicado).toBe(true);
  });

  it('publicar no cambia la actividad, la información ni el precio (FR-012)', () => {
    const producto = registrar({ precio: '5', categoria: 'HOGAR' });

    producto.cambiarPublicacion(true, DESPUES);

    expect(producto.estado).toBe(EstadoProducto.ACTIVO);
    expect(producto.categoria).toBe('HOGAR');
    expect(producto.precio?.aTexto()).toBe('5.00');
  });
});

describe('Producto: vista de gestión (FR-011, FR-018)', () => {
  it('incluye negocioId, precio como cadena y ambos estados, sin otros datos', () => {
    const producto = registrar({ descripcion: 'x', categoria: 'HOGAR', precio: '5' });

    expect(producto.vista()).toEqual({
      id: producto.id,
      negocioId: 'n-1',
      nombre: 'Pan integral',
      descripcion: 'x',
      categoria: 'HOGAR',
      precio: '5.00',
      estado: 'ACTIVO',
      publicado: false,
    });
  });

  it('un producto sin precio devuelve precio nulo', () => {
    expect(registrar().vista().precio).toBeNull();
  });

  it('esIdValido reconoce solo UUID', () => {
    expect(Producto.esIdValido('00000000-0000-4000-8000-000000000000')).toBe(true);
    expect(Producto.esIdValido('no-es-un-uuid')).toBe(false);
    expect(Producto.esIdValido(5)).toBe(false);
  });
});
