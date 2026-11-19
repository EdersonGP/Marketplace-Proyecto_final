const FORMATO_PRECIO = /^\d{1,6}(\.\d{1,2})?$/;
const MINIMO_CENTAVOS = 1; // 0,01
const MAXIMO_CENTAVOS = 99_999_999; // 999 999,99

/**
 * Precio de un producto (RF-14, A-4): mayor que cero, hasta 2 decimales y máximo 999 999,99.
 * Se trabaja en centavos enteros y se recibe y devuelve como cadena decimal para evitar errores de
 * coma flotante (research.md §4). No modela moneda: la plataforma usa una sola.
 */
export class Precio {
  private constructor(readonly centavos: number) {}

  /** Devuelve null si el valor no es una cadena decimal válida dentro del rango. */
  static desde(valor: unknown): Precio | null {
    if (typeof valor !== 'string') return null;
    const texto = valor.trim();
    if (!FORMATO_PRECIO.test(texto)) return null;
    const [enteros, decimales = ''] = texto.split('.');
    const centavos = Number(enteros) * 100 + Number(decimales.padEnd(2, '0'));
    if (centavos < MINIMO_CENTAVOS || centavos > MAXIMO_CENTAVOS) return null;
    return new Precio(centavos);
  }

  aTexto(): string {
    const enteros = Math.floor(this.centavos / 100);
    const decimales = String(this.centavos % 100).padStart(2, '0');
    return `${enteros}.${decimales}`;
  }
}
