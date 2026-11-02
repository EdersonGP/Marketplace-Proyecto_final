import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'eventos_seguridad' })
export class EventoSeguridadEntidad {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  tipo: string;

  @Column({ name: 'usuario_id', type: 'uuid', nullable: true })
  usuarioId: string | null;

  @Column({ name: 'ocurrido_en', type: 'timestamptz' })
  ocurridoEn: Date;

  @Column({ type: 'jsonb', default: () => "'{}'" })
  detalle: Record<string, unknown>;
}
