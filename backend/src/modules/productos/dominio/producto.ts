import { randomUUID } from 'node:crypto';
import { esCategoriaProducto } from './categoria-producto';
import { DatosInvalidos } from './errores';
import { EstadoProducto, esEstadoProducto } from './estado-producto';
import { Precio } from './precio';

export const NOMBRE_MAX = 120;
export const DESCRIPCION_MAX = 1000;

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface DatosProducto {
  id: string;
  negocioId: string;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  precio: Precio | null;
  estado: EstadoProducto;
  publicado: boolean;
  creadoEn: Date;
  actualizadoEn: Date;
}

/** Valores que cambiaron en una operación; el repositorio persiste solo estas columnas. */
export type CambiosProducto = Partial<
  Pick<DatosProducto, 'nombre' | 'descripcion' | 'categoria' | 'precio' | 'estado' | 'publicado'>
>;

export interface CambiosInformacion {
  nombre?: unknown;
  descripcion?: unknown;
  categoria?: unknown;
  precio?: unknown;
}

/** Representación de gestión del producto (FR-011, FR-018): nunca incluye al responsable. */
export interface VistaProducto {
  id: string;
  negocioId: string;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  precio: string | null;
  estado: EstadoProducto;
  publicado: boolean;
}

type Errores = Record<string, string>;

const MENSAJE_PRECIO_REQUERIDO = 'Un producto publicado debe tener precio.';

export class Producto {
  private constructor(private datos: DatosProducto) {}

  static esIdValido(id: unknown): id is string {
    return typeof id === 'string' && FORMATO_UUID.test(id);
  }

  /** HU-09 · RF-11, RF-15, RF-16. El producto nace ACTIVO, no publicado y en el negocio indicado. */
  static registrar(entrada: {
    negocioId: string;
    nombre: unknown;
    descripcion?: unknown;
    categoria?: unknown;
    precio?: unknown;
    ahora: Date;
    id?: string;
  }): Producto {
    const errores: Errores = {};
    const nombre = Producto.validarNombre(entrada.nombre, errores);
    const descripcion = Producto.validarTexto(
      'descripcion',
      entrada.descripcion,
      DESCRIPCION_MAX,
      errores,
    );
    const categoria = Producto.validarCategoria(entrada.categoria, errores);
    const precio = Producto.validarPrecio(entrada.precio, errores);
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);

    return new Producto({
      id: entrada.id ?? randomUUID(),
      negocioId: entrada.negocioId,
      nombre,
      descripcion,
      categoria,
      precio,
      estado: EstadoProducto.ACTIVO,
      publicado: false,
      creadoEn: entrada.ahora,
      actualizadoEn: entrada.ahora,
    });
  }

  static reconstruir(datos: DatosProducto): Producto {
    return new Producto({ ...datos });
  }

  /**
   * HU-10 · RF-12, RF-14, RF-15. Modifica solo los campos enviados. Si algún dato es inválido no
   * cambia nada. Devuelve los valores que se modificaron. No toca la actividad ni la publicación.
   */
  actualizar(cambios: CambiosInformacion, ahora: Date): CambiosProducto {
    const errores: Errores = {};
    const resultado: CambiosProducto = {};

    if (cambios.nombre !== undefined) {
      resultado.nombre = Producto.validarNombre(cambios.nombre, errores);
    }
    if (cambios.descripcion !== undefined) {
      resultado.descripcion = Producto.validarTexto(
        'descripcion',
        cambios.descripcion,
        DESCRIPCION_MAX,
        errores,
      );
    }
    if (cambios.categoria !== undefined) {
      resultado.categoria = Producto.validarCategoria(cambios.categoria, errores);
    }
    if (cambios.precio !== undefined) {
      resultado.precio = Producto.validarPrecio(cambios.precio, errores);
      if (resultado.precio === null && this.datos.publicado && !errores.precio) {
        errores.precio = MENSAJE_PRECIO_REQUERIDO;
      }
    }
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);
    return this.aplicar(resultado, ahora);
  }

  /** HU-11 · RF-13. Fija la actividad indicada; pedir la que ya tiene no cambia nada ni falla. */
  cambiarEstado(estado: unknown, ahora: Date): CambiosProducto {
    if (!esEstadoProducto(estado)) {
      throw new DatosInvalidos({ estado: 'El estado debe ser ACTIVO o DESACTIVADO.' });
    }
    if (estado === this.datos.estado) return {};
    return this.aplicar({ estado }, ahora);
  }

  /**
   * HU-12 · RF-17. Publica o despublica. Publicar exige precio (D-2); pedir la publicación que ya
   * tiene no cambia nada ni falla. Es independiente de la actividad (D-1).
   */
  cambiarPublicacion(publicado: unknown, ahora: Date): CambiosProducto {
    if (typeof publicado !== 'boolean') {
      throw new DatosInvalidos({ publicado: 'Debe indicarse verdadero o falso.' });
    }
    if (publicado && this.datos.precio === null) {
      throw new DatosInvalidos({ precio: 'El producto necesita un precio para publicarse.' });
    }
    if (publicado === this.datos.publicado) return {};
    return this.aplicar({ publicado }, ahora);
  }

  vista(): VistaProducto {
    return {
      id: this.datos.id,
      negocioId: this.datos.negocioId,
      nombre: this.datos.nombre,
      descripcion: this.datos.descripcion,
      categoria: this.datos.categoria,
      precio: this.datos.precio ? this.datos.precio.aTexto() : null,
      estado: this.datos.estado,
      publicado: this.datos.publicado,
    };
  }

  get id(): string {
    return this.datos.id;
  }
  get negocioId(): string {
    return this.datos.negocioId;
  }
  get nombre(): string {
    return this.datos.nombre;
  }
  get descripcion(): string | null {
    return this.datos.descripcion;
  }
  get categoria(): string | null {
    return this.datos.categoria;
  }
  get precio(): Precio | null {
    return this.datos.precio;
  }
  get estado(): EstadoProducto {
    return this.datos.estado;
  }
  get publicado(): boolean {
    return this.datos.publicado;
  }
  get creadoEn(): Date {
    return this.datos.creadoEn;
  }
  get actualizadoEn(): Date {
    return this.datos.actualizadoEn;
  }

  private aplicar(cambios: CambiosProducto, ahora: Date): CambiosProducto {
    if (Object.keys(cambios).length === 0) return {};
    this.datos = { ...this.datos, ...cambios, actualizadoEn: ahora };
    return cambios;
  }

  private static validarNombre(valor: unknown, errores: Errores): string {
    if (typeof valor !== 'string' || valor.trim() === '') {
      errores.nombre = 'El nombre es obligatorio.';
      return '';
    }
    const nombre = valor.trim();
    if (nombre.length > NOMBRE_MAX) {
      errores.nombre = `El nombre no puede superar ${NOMBRE_MAX} caracteres.`;
    }
    return nombre;
  }

  /** Texto opcional: nulo, indefinido o en blanco equivale a «sin dato». */
  private static validarTexto(
    campo: string,
    valor: unknown,
    maximo: number,
    errores: Errores,
  ): string | null {
    if (valor === undefined || valor === null) return null;
    if (typeof valor !== 'string') {
      errores[campo] = 'Debe ser un texto.';
      return null;
    }
    const texto = valor.trim();
    if (texto === '') return null;
    if (texto.length > maximo) {
      errores[campo] = `No puede superar ${maximo} caracteres.`;
      return null;
    }
    return texto;
  }

  private static validarCategoria(valor: unknown, errores: Errores): string | null {
    if (valor === undefined || valor === null) return null;
    if (typeof valor === 'string' && valor.trim() === '') return null;
    if (!esCategoriaProducto(valor)) {
      errores.categoria = 'La categoría debe ser una de las categorías predefinidas.';
      return null;
    }
    return valor;
  }

  private static validarPrecio(valor: unknown, errores: Errores): Precio | null {
    if (valor === undefined || valor === null) return null;
    if (typeof valor === 'string' && valor.trim() === '') return null;
    const precio = Precio.desde(valor);
    if (!precio) {
      errores.precio =
        'El precio debe ser un valor mayor que cero, con hasta 2 decimales y máximo 999999.99.';
    }
    return precio;
  }
}
