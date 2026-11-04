import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearNegocios1730000000004 implements MigrationInterface {
  name = 'CrearNegocios1730000000004';

  async up(queryRunner: QueryRunner): Promise<void> {
    // responsable_id es el identificador de un usuario (otro módulo): sin clave foránea para no
    // acoplar los esquemas (Principio III). La unicidad garantiza un negocio por usuario (FR-004).
    await queryRunner.query(`
      CREATE TABLE negocios (
        id uuid PRIMARY KEY,
        responsable_id uuid NOT NULL,
        nombre varchar(120) NOT NULL,
        descripcion varchar(1000) NULL,
        categoria varchar(80) NULL,
        horario_atencion varchar(200) NULL,
        contacto varchar(200) NULL,
        ubicacion varchar(300) NULL,
        estado varchar(12) NOT NULL CHECK (estado IN ('ACTIVO', 'DESACTIVADO')),
        creado_en timestamptz NOT NULL,
        actualizado_en timestamptz NOT NULL,
        CONSTRAINT uq_negocios_responsable UNIQUE (responsable_id)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE negocios');
  }
}
