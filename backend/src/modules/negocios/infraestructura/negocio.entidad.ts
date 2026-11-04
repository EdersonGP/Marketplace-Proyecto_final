import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'negocios' })
export class NegocioEntidad {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'responsable_id', type: 'uuid', unique: true })
  responsableId: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  categoria: string | null;

  @Column({ name: 'horario_atencion', type: 'varchar', length: 200, nullable: true })
  horarioAtencion: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  contacto: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  ubicacion: string | null;

  @Column({ type: 'varchar', length: 12 })
  estado: string;

  @Column({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
