import { Precio } from '../../../../src/modules/productos/dominio/precio';

// RF-14 · FR-004 · A-4 · research.md §4
describe('Precio', () => {
  it.each([
    ['12.50', 1250, '12.50'],
    ['12.5', 1250, '12.50'],
    ['12', 1200, '12.00'],
    ['0.01', 1, '0.01'],
    ['999999.99', 99999999, '999999.99'],
    ['  7.30  ', 730, '7.30'],
  ])('acepta %p', (entrada, centavos, texto) => {
    const precio = Precio.desde(entrada);

    expect(precio?.centavos).toBe(centavos);
    expect(precio?.aTexto()).toBe(texto);
  });

  it.each([
    '0',
    '0.00',
    '-1',
    '-0.50',
    '1.234',
    '1,50',
    'abc',
    '',
    '   ',
    '1000000',
    '1000000.00',
    '12.',
    '.5',
    '1e3',
    12.5,
    0,
    null,
    undefined,
    {},
    true,
  ])('rechaza %p', (entrada) => {
    expect(Precio.desde(entrada)).toBeNull();
  });
});
