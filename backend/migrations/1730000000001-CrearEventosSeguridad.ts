import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearEventosSeguridad1730000000001 implements MigrationInterface {
  name = 'CrearEventosSeguridad1730000000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE eventos_seguridad (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tipo varchar(50) NOT NULL,
        usuario_id uuid NULL,
        ocurrido_en timestamptz NOT NULL,
        detalle jsonb NOT NULL DEFAULT '{}'
      )
    `);
    await queryRunner.query(
      'CREATE INDEX idx_eventos_seguridad_ocurrido_en ON eventos_seguridad (ocurrido_en)',
    );
    await queryRunner.query(
      'CREATE INDEX idx_eventos_seguridad_usuario ON eventos_seguridad (usuario_id)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE eventos_seguridad');
  }
}
