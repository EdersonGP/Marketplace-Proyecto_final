import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'productos' })
export class ProductoEntidad {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'negocio_id', type: 'uuid' })
  negocioId: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  categoria: string | null;

  /** numeric(8,2): el controlador de la base lo devuelve como cadena decimal, p. ej. "12.50". */
  @Column({ type: 'numeric', precision: 8, scale: 2, nullable: true })
  precio: string | null;

  @Column({ type: 'varchar', length: 12 })
  estado: string;

  @Column({ type: 'boolean', default: false })
  publicado: boolean;

  @Column({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
