import { EstadoNegocio } from '../../../../src/modules/negocios/dominio/estado-negocio';
import { DatosInvalidos } from '../../../../src/modules/negocios/dominio/errores';
import { Negocio } from '../../../../src/modules/negocios/dominio/negocio';

// HU-05, HU-06, HU-07, HU-08 · FR-002, FR-005 a FR-009, FR-011
const AHORA = new Date('2026-01-01T12:00:00.000Z');
const DESPUES = new Date('2026-01-02T12:00:00.000Z');

const registrar = (sobrescribir: Record<string, unknown> = {}) =>
  Negocio.registrar({
    responsableId: 'usuario-1',
    nombre: 'Panadería Don Pepe',
    ahora: AHORA,
    ...sobrescribir,
  });

const campos = (accion: () => unknown): Record<string, string> => {
  try {
    accion();
  } catch (error) {
    if (error instanceof DatosInvalidos) return error.campos;
    throw error;
  }
  throw new Error('Se esperaba DatosInvalidos');
};

describe('Negocio · registro', () => {
  it('nace ACTIVO, sin ubicación y asociado a su responsable', () => {
    const negocio = registrar();

    expect(negocio.estado).toBe(EstadoNegocio.ACTIVO);
    expect(negocio.ubicacion).toBeNull();
    expect(negocio.responsableId).toBe('usuario-1');
    expect(negocio.id).toEqual(expect.any(String));
    expect(negocio.creadoEn).toEqual(AHORA);
  });

  it('el nombre es obligatorio, se recorta y admite de 1 a 120 caracteres', () => {
    expect(registrar({ nombre: '  Tienda  ' }).nombre).toBe('Tienda');
    expect(registrar({ nombre: 'a'.repeat(120) }).nombre).toHaveLength(120);
    expect(campos(() => registrar({ nombre: '' }))).toHaveProperty('nombre');
    expect(campos(() => registrar({ nombre: '   ' }))).toHaveProperty('nombre');
    expect(campos(() => registrar({ nombre: undefined }))).toHaveProperty('nombre');
    expect(campos(() => registrar({ nombre: 'a'.repeat(121) }))).toHaveProperty('nombre');
    expect(campos(() => registrar({ nombre: 123 }))).toHaveProperty('nombre');
  });

  it.each([
    ['descripcion', 1000],
    ['categoria', 80],
    ['horarioAtencion', 200],
    ['contacto', 200],
  ])('el campo opcional %s acepta hasta %i caracteres y rechaza más', (campo, maximo) => {
    expect(registrar({ [campo]: 'a'.repeat(maximo) })).toBeDefined();
    expect(campos(() => registrar({ [campo]: 'a'.repeat(maximo + 1) }))).toHaveProperty(campo);
  });

  it.each(['', '   ', null, undefined])('un texto opcional %p equivale a "sin dato"', (valor) => {
    const negocio = registrar({
      descripcion: valor,
      categoria: valor,
      horarioAtencion: valor,
      contacto: valor,
    });

    expect(negocio.descripcion).toBeNull();
    expect(negocio.categoria).toBeNull();
    expect(negocio.horarioAtencion).toBeNull();
    expect(negocio.contacto).toBeNull();
  });

  it('un texto opcional que no es texto es inválido', () => {
    expect(campos(() => registrar({ categoria: 5 }))).toHaveProperty('categoria');
  });

  it('informa todos los campos inválidos a la vez', () => {
    const errores = campos(() =>
      registrar({ nombre: '', descripcion: 'a'.repeat(1001), contacto: 7 }),
    );

    expect(Object.keys(errores).sort()).toEqual(['contacto', 'descripcion', 'nombre']);
  });
});

describe('Negocio · actualizar información (parcial)', () => {
  it('modifica solo los campos enviados y devuelve lo que cambió', () => {
    const negocio = registrar({ descripcion: 'Pan fresco', categoria: 'Alimentos' });

    const cambios = negocio.actualizarInformacion(
      { nombre: 'Panadería Pepe', contacto: '999 111 222' },
      DESPUES,
    );

    expect(cambios).toEqual({ nombre: 'Panadería Pepe', contacto: '999 111 222' });
    expect(negocio.nombre).toBe('Panadería Pepe');
    expect(negocio.contacto).toBe('999 111 222');
    expect(negocio.descripcion).toBe('Pan fresco');
    expect(negocio.categoria).toBe('Alimentos');
    expect(negocio.actualizadoEn).toEqual(DESPUES);
  });

  it('un campo opcional enviado vacío o null queda sin dato', () => {
    const negocio = registrar({ descripcion: 'Pan fresco', categoria: 'Alimentos' });

    const cambios = negocio.actualizarInformacion({ descripcion: '', categoria: null }, DESPUES);

    expect(cambios).toEqual({ descripcion: null, categoria: null });
    expect(negocio.descripcion).toBeNull();
    expect(negocio.categoria).toBeNull();
  });

  it('el nombre no puede quedar vacío', () => {
    const negocio = registrar();

    expect(campos(() => negocio.actualizarInformacion({ nombre: '  ' }, DESPUES))).toHaveProperty(
      'nombre',
    );
    expect(campos(() => negocio.actualizarInformacion({ nombre: null }, DESPUES))).toHaveProperty(
      'nombre',
    );
    expect(negocio.nombre).toBe('Panadería Don Pepe');
  });

  it('si algún dato es inválido no cambia nada', () => {
    const negocio = registrar({ descripcion: 'Original' });

    expect(() =>
      negocio.actualizarInformacion(
        { nombre: 'Nuevo nombre', descripcion: 'a'.repeat(1001) },
        DESPUES,
      ),
    ).toThrow(DatosInvalidos);

    expect(negocio.nombre).toBe('Panadería Don Pepe');
    expect(negocio.descripcion).toBe('Original');
    expect(negocio.actualizadoEn).toEqual(AHORA);
  });

  it('sin campos enviados no cambia nada', () => {
    const negocio = registrar();

    expect(negocio.actualizarInformacion({}, DESPUES)).toEqual({});
    expect(negocio.actualizadoEn).toEqual(AHORA);
  });

  it('no modifica la ubicación ni el estado', () => {
    const negocio = registrar();
    negocio.cambiarUbicacion('Av. Principal 123', AHORA);

    negocio.actualizarInformacion({ nombre: 'Otro' }, DESPUES);

    expect(negocio.ubicacion).toBe('Av. Principal 123');
    expect(negocio.estado).toBe(EstadoNegocio.ACTIVO);
  });
});

describe('Negocio · ubicación', () => {
  it('se registra, se modifica y se elimina', () => {
    const negocio = registrar();

    expect(negocio.cambiarUbicacion('  Jr. Lima 45, Ayacucho  ', DESPUES)).toEqual({
      ubicacion: 'Jr. Lima 45, Ayacucho',
    });
    expect(negocio.ubicacion).toBe('Jr. Lima 45, Ayacucho');

    negocio.cambiarUbicacion('Av. Nueva 9', DESPUES);
    expect(negocio.ubicacion).toBe('Av. Nueva 9');

    expect(negocio.cambiarUbicacion(null, DESPUES)).toEqual({ ubicacion: null });
    expect(negocio.ubicacion).toBeNull();
    negocio.cambiarUbicacion('Otra', DESPUES);
    negocio.cambiarUbicacion('   ', DESPUES);
    expect(negocio.ubicacion).toBeNull();
  });

  it('acepta hasta 300 caracteres y rechaza más conservando la anterior', () => {
    const negocio = registrar();
    negocio.cambiarUbicacion('Av. Principal 123', AHORA);

    expect(() => negocio.cambiarUbicacion('a'.repeat(300), DESPUES)).not.toThrow();
    expect(campos(() => negocio.cambiarUbicacion('a'.repeat(301), DESPUES))).toHaveProperty(
      'ubicacion',
    );
    expect(negocio.ubicacion).toHaveLength(300);
  });

  it('una ubicación que no es texto es inválida y no cambia nada', () => {
    const negocio = registrar();
    negocio.cambiarUbicacion('Av. Principal 123', AHORA);

    expect(campos(() => negocio.cambiarUbicacion(12345, DESPUES))).toHaveProperty('ubicacion');
    expect(negocio.ubicacion).toBe('Av. Principal 123');
  });
});

describe('Negocio · estado', () => {
  it('se desactiva y se reactiva', () => {
    const negocio = registrar();

    expect(negocio.cambiarEstado(EstadoNegocio.DESACTIVADO, DESPUES)).toEqual({
      estado: EstadoNegocio.DESACTIVADO,
    });
    expect(negocio.estado).toBe(EstadoNegocio.DESACTIVADO);
    expect(negocio.cambiarEstado(EstadoNegocio.ACTIVO, DESPUES)).toEqual({
      estado: EstadoNegocio.ACTIVO,
    });
    expect(negocio.estado).toBe(EstadoNegocio.ACTIVO);
  });

  it('pedir el estado que ya tiene es idempotente: sin error ni cambios', () => {
    const negocio = registrar();

    expect(negocio.cambiarEstado(EstadoNegocio.ACTIVO, DESPUES)).toEqual({});
    expect(negocio.actualizadoEn).toEqual(AHORA);
  });

  it.each(['SUSPENDIDO', '', null, 1, undefined])('un estado inválido (%p) se rechaza', (valor) => {
    const negocio = registrar();

    expect(campos(() => negocio.cambiarEstado(valor, DESPUES))).toHaveProperty('estado');
    expect(negocio.estado).toBe(EstadoNegocio.ACTIVO);
  });
});

describe('Negocio · vista pública', () => {
  it('incluye los datos públicos y nunca al responsable', () => {
    const negocio = registrar({ descripcion: 'Pan', categoria: 'Alimentos', contacto: '999' });
    negocio.cambiarUbicacion('Av. Principal 123', AHORA);

    const vista = negocio.vistaPublica();

    expect(vista).toEqual({
      id: negocio.id,
      nombre: 'Panadería Don Pepe',
      descripcion: 'Pan',
      categoria: 'Alimentos',
      horarioAtencion: null,
      contacto: '999',
      ubicacion: 'Av. Principal 123',
      estado: EstadoNegocio.ACTIVO,
    });
    expect(JSON.stringify(vista)).not.toContain('usuario-1');
    expect(vista).not.toHaveProperty('responsableId');
  });

  it('un negocio desactivado conserva toda su información en la vista', () => {
    const negocio = registrar({ descripcion: 'Pan' });
    negocio.cambiarEstado(EstadoNegocio.DESACTIVADO, DESPUES);

    expect(negocio.vistaPublica()).toMatchObject({
      estado: EstadoNegocio.DESACTIVADO,
      descripcion: 'Pan',
    });
  });
});
