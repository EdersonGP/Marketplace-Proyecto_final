import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'sesiones' })
export class SesionEntidad {
  @PrimaryColumn({ type: 'char', length: 64 })
  huella: string;

  @Column({ name: 'usuario_id', type: 'uuid' })
  usuarioId: string;

  @Column({ name: 'creada_en', type: 'timestamptz' })
  creadaEn: Date;

  @Column({ name: 'ultima_actividad_en', type: 'timestamptz' })
  ultimaActividadEn: Date;

  @Column({ name: 'cerrada_en', type: 'timestamptz', nullable: true })
  cerradaEn: Date | null;
}
