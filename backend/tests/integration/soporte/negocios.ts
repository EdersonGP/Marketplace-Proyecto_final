import { randomUUID } from 'node:crypto';
import { AplicacionDePrueba } from './aplicacion';
import { UsuarioDePrueba, crearUsuarioConSesion } from './usuarios';

export const NEGOCIO_VALIDO = {
  nombre: 'Panadería Don Pepe',
  descripcion: 'Pan artesanal todos los días',
  categoria: 'Alimentos',
  horarioAtencion: 'Lun a Sáb 7:00 a 20:00',
  contacto: '999 111 222',
};

export interface VendedorDePrueba extends UsuarioDePrueba {
  negocioId: string;
}

/** Crea un usuario Negocio/Vendedor con sesión, sin negocio (para probar el registro). */
export function crearVendedor(ctx: AplicacionDePrueba, correo: string): Promise<UsuarioDePrueba> {
  return crearUsuarioConSesion(ctx, correo, 'NEGOCIO_VENDEDOR');
}

/**
 * Crea un Negocio/Vendedor con sesión y su negocio insertado directamente en la base, de modo que
 * las pruebas de consulta, actualización y estado no dependen de la API de registro.
 */
export async function crearVendedorConNegocio(
  ctx: AplicacionDePrueba,
  correo: string,
  datos: Partial<typeof NEGOCIO_VALIDO> & { ubicacion?: string; estado?: string } = {},
): Promise<VendedorDePrueba> {
  const vendedor = await crearVendedor(ctx, correo);
  const negocioId = randomUUID();
  const negocio = { ...NEGOCIO_VALIDO, ubicacion: null, estado: 'ACTIVO', ...datos };
  const ahora = ctx.reloj.ahora();
  await ctx.dataSource.query(
    `INSERT INTO negocios
       (id, responsable_id, nombre, descripcion, categoria, horario_atencion, contacto,
        ubicacion, estado, creado_en, actualizado_en)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)`,
    [
      negocioId,
      vendedor.id,
      negocio.nombre,
      negocio.descripcion,
      negocio.categoria,
      negocio.horarioAtencion,
      negocio.contacto,
      negocio.ubicacion,
      negocio.estado,
      ahora,
    ],
  );
  return { ...vendedor, negocioId };
}

export async function filaNegocio(ctx: AplicacionDePrueba, id: string) {
  const filas = await ctx.dataSource.query('SELECT * FROM negocios WHERE id = $1', [id]);
  return filas[0];
}
