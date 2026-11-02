import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'intentos_acceso' })
export class IntentoAccesoEntidad {
  @PrimaryColumn({ type: 'varchar', length: 254 })
  correo: string;

  @Column({ name: 'fallos_consecutivos', type: 'integer', default: 0 })
  fallosConsecutivos: number;

  @Column({ name: 'bloqueado_hasta', type: 'timestamptz', nullable: true })
  bloqueadoHasta: Date | null;
}
