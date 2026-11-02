import { DatosInvalidos } from '../../../../src/modules/usuarios/dominio/errores';
import { Rol } from '../../../../src/modules/usuarios/dominio/rol';
import { Usuario } from '../../../../src/modules/usuarios/dominio/usuario';

const AHORA = new Date('2026-01-01T12:00:00.000Z');

const registrar = (sobrescribir: Record<string, unknown> = {}) =>
  Usuario.registrar({
    correo: 'ana@ejemplo.com',
    contrasena: 'contrasena-valida',
    nombreCompleto: 'Ana Pérez',
    credencial: 'hash',
    ahora: AHORA,
    ...sobrescribir,
  });

const camposInvalidos = (accion: () => unknown): Record<string, string> => {
  try {
    accion();
  } catch (error) {
    if (error instanceof DatosInvalidos) return error.campos;
    throw error;
  }
  throw new Error('Se esperaba DatosInvalidos');
};

describe('Usuario (HU-01, FR-002, FR-014)', () => {
  it('se registra siempre con el rol inicial CLIENTE', () => {
    expect(registrar().rol).toBe(Rol.CLIENTE);
  });

  it('normaliza el correo a minúsculas y sin espacios', () => {
    expect(registrar({ correo: '  ANA@Ejemplo.COM ' }).correo).toBe('ana@ejemplo.com');
  });

  it.each(['sin-arroba', 'a@b', '@ejemplo.com', 'ana@', 'a na@ejemplo.com', ''])(
    'rechaza el correo inválido "%s"',
    (correo) => {
      expect(camposInvalidos(() => registrar({ correo }))).toHaveProperty('correo');
    },
  );

  it('rechaza un correo ausente', () => {
    expect(camposInvalidos(() => registrar({ correo: undefined }))).toHaveProperty('correo');
  });

  it.each([7, 129])('rechaza una contraseña de %i caracteres', (largo) => {
    expect(camposInvalidos(() => registrar({ contrasena: 'a'.repeat(largo) }))).toHaveProperty(
      'contrasena',
    );
  });

  it.each([8, 128])('acepta una contraseña de %i caracteres', (largo) => {
    expect(() => registrar({ contrasena: 'a'.repeat(largo) })).not.toThrow();
  });

  it('rechaza una contraseña que no es texto', () => {
    expect(camposInvalidos(() => registrar({ contrasena: 12345678 }))).toHaveProperty('contrasena');
  });

  it('exige nombre de 1 a 120 caracteres', () => {
    expect(camposInvalidos(() => registrar({ nombreCompleto: '   ' }))).toHaveProperty(
      'nombreCompleto',
    );
    expect(camposInvalidos(() => registrar({ nombreCompleto: 'a'.repeat(121) }))).toHaveProperty(
      'nombreCompleto',
    );
    expect(registrar({ nombreCompleto: 'a'.repeat(120) }).nombreCompleto).toHaveLength(120);
  });

  it('el teléfono es opcional y debe tener un formato razonable', () => {
    expect(registrar().telefono).toBeNull();
    expect(registrar({ telefono: '+51 987 654 321' }).telefono).toBe('+51 987 654 321');
    expect(camposInvalidos(() => registrar({ telefono: 'abc' }))).toHaveProperty('telefono');
  });

  it('informa todos los campos inválidos a la vez', () => {
    const campos = camposInvalidos(() =>
      registrar({ correo: 'x', contrasena: '1', nombreCompleto: '' }),
    );
    expect(Object.keys(campos).sort()).toEqual(['contrasena', 'correo', 'nombreCompleto']);
  });

  it('actualizar el perfil cambia nombre y teléfono, pero no el correo ni el rol', () => {
    const usuario = registrar();
    const despues = new Date('2026-01-02T00:00:00.000Z');

    usuario.actualizarPerfil({ nombreCompleto: ' Ana María ', telefono: '999 888 777' }, despues);

    expect(usuario.nombreCompleto).toBe('Ana María');
    expect(usuario.telefono).toBe('999 888 777');
    expect(usuario.correo).toBe('ana@ejemplo.com');
    expect(usuario.rol).toBe(Rol.CLIENTE);
    expect(usuario.actualizadoEn).toEqual(despues);
  });

  it('un perfil con datos inválidos no cambia nada', () => {
    const usuario = registrar();

    expect(() =>
      usuario.actualizarPerfil({ nombreCompleto: 'Nuevo', telefono: 'abc' }, AHORA),
    ).toThrow(DatosInvalidos);
    expect(usuario.nombreCompleto).toBe('Ana Pérez');
  });
});
