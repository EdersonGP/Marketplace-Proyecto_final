import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearSesionesEIntentosAcceso1730000000003 implements MigrationInterface {
  name = 'CrearSesionesEIntentosAcceso1730000000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    // La clave es la huella (SHA-256) del identificador; el identificador completo no se guarda.
    await queryRunner.query(`
      CREATE TABLE sesiones (
        huella char(64) PRIMARY KEY,
        usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
        creada_en timestamptz NOT NULL,
        ultima_actividad_en timestamptz NOT NULL,
        cerrada_en timestamptz NULL
      )
    `);
    await queryRunner.query('CREATE INDEX idx_sesiones_usuario ON sesiones (usuario_id)');
    await queryRunner.query(`
      CREATE TABLE intentos_acceso (
        correo varchar(254) PRIMARY KEY,
        fallos_consecutivos integer NOT NULL DEFAULT 0,
        bloqueado_hasta timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE intentos_acceso');
    await queryRunner.query('DROP TABLE sesiones');
  }
}
