import { randomUUID } from 'node:crypto';
import { DatosInvalidos } from './errores';
import { EstadoNegocio, esEstadoNegocio } from './estado-negocio';

export const NOMBRE_MAX = 120;
export const DESCRIPCION_MAX = 1000;
export const CATEGORIA_MAX = 80;
export const HORARIO_MAX = 200;
export const CONTACTO_MAX = 200;
export const UBICACION_MAX = 300;

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface DatosNegocio {
  id: string;
  responsableId: string;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  horarioAtencion: string | null;
  contacto: string | null;
  ubicacion: string | null;
  estado: EstadoNegocio;
  creadoEn: Date;
  actualizadoEn: Date;
}

/** Valores que cambiaron en una operación; el repositorio persiste solo estas columnas. */
export type CambiosNegocio = Partial<
  Pick<
    DatosNegocio,
    'nombre' | 'descripcion' | 'categoria' | 'horarioAtencion' | 'contacto' | 'ubicacion' | 'estado'
  >
>;

export interface CambiosInformacion {
  nombre?: unknown;
  descripcion?: unknown;
  categoria?: unknown;
  horarioAtencion?: unknown;
  contacto?: unknown;
}

/** Información pública del negocio (FR-010, FR-011): nunca incluye al responsable. */
export interface VistaPublicaNegocio {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  horarioAtencion: string | null;
  contacto: string | null;
  ubicacion: string | null;
  estado: EstadoNegocio;
}

const LIMITES_OPCIONALES = {
  descripcion: DESCRIPCION_MAX,
  categoria: CATEGORIA_MAX,
  horarioAtencion: HORARIO_MAX,
  contacto: CONTACTO_MAX,
} as const;

type CampoOpcional = keyof typeof LIMITES_OPCIONALES;

export class Negocio {
  private constructor(private datos: DatosNegocio) {}

  static esIdValido(id: unknown): id is string {
    return typeof id === 'string' && FORMATO_UUID.test(id);
  }

  /** HU-05 · RF-06. El negocio nace ACTIVO, sin ubicación y asociado a su responsable. */
  static registrar(entrada: {
    responsableId: string;
    nombre: unknown;
    descripcion?: unknown;
    categoria?: unknown;
    horarioAtencion?: unknown;
    contacto?: unknown;
    ahora: Date;
    id?: string;
  }): Negocio {
    const errores: Record<string, string> = {};
    const nombre = Negocio.validarNombre(entrada.nombre, errores);
    const opcionales = {} as Record<CampoOpcional, string | null>;
    for (const campo of Object.keys(LIMITES_OPCIONALES) as CampoOpcional[]) {
      opcionales[campo] = Negocio.validarOpcional(campo, entrada[campo], errores);
    }
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);

    return new Negocio({
      id: entrada.id ?? randomUUID(),
      responsableId: entrada.responsableId,
      nombre,
      ...opcionales,
      ubicacion: null,
      estado: EstadoNegocio.ACTIVO,
      creadoEn: entrada.ahora,
      actualizadoEn: entrada.ahora,
    });
  }

  static reconstruir(datos: DatosNegocio): Negocio {
    return new Negocio({ ...datos });
  }

  /**
   * HU-06 · RF-07. Modifica solo los campos enviados. Si algún dato es inválido no cambia nada.
   * Devuelve los valores que se modificaron.
   */
  actualizarInformacion(cambios: CambiosInformacion, ahora: Date): CambiosNegocio {
    const errores: Record<string, string> = {};
    const resultado: CambiosNegocio = {};

    if (cambios.nombre !== undefined) {
      resultado.nombre = Negocio.validarNombre(cambios.nombre, errores);
    }
    for (const campo of Object.keys(LIMITES_OPCIONALES) as CampoOpcional[]) {
      if (cambios[campo] !== undefined) {
        resultado[campo] = Negocio.validarOpcional(campo, cambios[campo], errores);
      }
    }
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);
    return this.aplicar(resultado, ahora);
  }

  /** HU-06 · RF-08. Dirección en texto; nula o vacía la elimina. */
  cambiarUbicacion(ubicacion: unknown, ahora: Date): CambiosNegocio {
    const errores: Record<string, string> = {};
    const valor = Negocio.validarTexto('ubicacion', ubicacion, UBICACION_MAX, errores);
    if (Object.keys(errores).length > 0) throw new DatosInvalidos(errores);
    return this.aplicar({ ubicacion: valor }, ahora);
  }

  /** HU-07 · RF-09. Fija el estado indicado; pedir el que ya tiene no cambia nada ni falla. */
  cambiarEstado(estado: unknown, ahora: Date): CambiosNegocio {
    if (!esEstadoNegocio(estado)) {
      throw new DatosInvalidos({ estado: 'El estado debe ser ACTIVO o DESACTIVADO.' });
    }
    if (estado === this.datos.estado) return {};
    return this.aplicar({ estado }, ahora);
  }

  vistaPublica(): VistaPublicaNegocio {
    return {
      id: this.datos.id,
      nombre: this.datos.nombre,
      descripcion: this.datos.descripcion,
      categoria: this.datos.categoria,
      horarioAtencion: this.datos.horarioAtencion,
      contacto: this.datos.contacto,
      ubicacion: this.datos.ubicacion,
      estado: this.datos.estado,
    };
  }

  get id(): string {
    return this.datos.id;
  }
  get responsableId(): string {
    return this.datos.responsableId;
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
  get horarioAtencion(): string | null {
    return this.datos.horarioAtencion;
  }
  get contacto(): string | null {
    return this.datos.contacto;
  }
  get ubicacion(): string | null {
    return this.datos.ubicacion;
  }
  get estado(): EstadoNegocio {
    return this.datos.estado;
  }
  get creadoEn(): Date {
    return this.datos.creadoEn;
  }
  get actualizadoEn(): Date {
    return this.datos.actualizadoEn;
  }

  private aplicar(cambios: CambiosNegocio, ahora: Date): CambiosNegocio {
    if (Object.keys(cambios).length === 0) return {};
    this.datos = { ...this.datos, ...cambios, actualizadoEn: ahora };
    return cambios;
  }

  private static validarNombre(valor: unknown, errores: Record<string, string>): string {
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

  private static validarOpcional(
    campo: CampoOpcional,
    valor: unknown,
    errores: Record<string, string>,
  ): string | null {
    return Negocio.validarTexto(campo, valor, LIMITES_OPCIONALES[campo], errores);
  }

  /** Texto opcional: nulo, indefinido o en blanco equivale a "sin dato". */
  private static validarTexto(
    campo: string,
    valor: unknown,
    maximo: number,
    errores: Record<string, string>,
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
}
