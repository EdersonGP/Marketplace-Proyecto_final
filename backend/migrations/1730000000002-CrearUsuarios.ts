import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearUsuarios1730000000002 implements MigrationInterface {
  name = 'CrearUsuarios1730000000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE usuarios (
        id uuid PRIMARY KEY,
        correo varchar(254) NOT NULL,
        credencial text NOT NULL,
        nombre_completo varchar(120) NOT NULL,
        telefono varchar(30) NULL,
        rol varchar(20) NOT NULL
          CHECK (rol IN ('CLIENTE', 'NEGOCIO_VENDEDOR', 'REPARTIDOR', 'ADMINISTRADOR')),
        creado_en timestamptz NOT NULL,
        actualizado_en timestamptz NOT NULL,
        CONSTRAINT uq_usuarios_correo UNIQUE (correo)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE usuarios');
  }
}
