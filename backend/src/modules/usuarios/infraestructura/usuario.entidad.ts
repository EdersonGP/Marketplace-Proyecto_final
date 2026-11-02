import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'usuarios' })
export class UsuarioEntidad {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 254, unique: true })
  correo: string;

  @Column({ type: 'text' })
  credencial: string;

  @Column({ name: 'nombre_completo', type: 'varchar', length: 120 })
  nombreCompleto: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 20 })
  rol: string;

  @Column({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}
