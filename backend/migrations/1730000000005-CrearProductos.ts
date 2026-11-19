import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearProductos1730000000005 implements MigrationInterface {
  name = 'CrearProductos1730000000005';

  async up(queryRunner: QueryRunner): Promise<void> {
    // negocio_id es el identificador de un negocio (otro módulo): sin clave foránea para no acoplar
    // los esquemas (Principio III). La categoría no lleva CHECK con la lista: la lista puede
    // cambiar y los productos existentes conservan su categoría (A-12). La invariante «un producto
    // publicado siempre tiene precio» (D-2) la garantiza la base ante solicitudes simultáneas.
    await queryRunner.query(`
      CREATE TABLE productos (
        id uuid PRIMARY KEY,
        negocio_id uuid NOT NULL,
        nombre varchar(120) NOT NULL,
        descripcion varchar(1000) NULL,
        categoria varchar(40) NULL,
        precio numeric(8,2) NULL,
        estado varchar(12) NOT NULL,
        publicado boolean NOT NULL DEFAULT false,
        creado_en timestamptz NOT NULL,
        actualizado_en timestamptz NOT NULL,
        CONSTRAINT ck_productos_precio_valido CHECK (precio IS NULL OR (precio > 0 AND precio <= 999999.99)),
        CONSTRAINT ck_productos_estado_valido CHECK (estado IN ('ACTIVO', 'DESACTIVADO')),
        CONSTRAINT ck_productos_publicado_con_precio CHECK (publicado = false OR precio IS NOT NULL)
      )
    `);
    await queryRunner.query('CREATE INDEX ix_productos_negocio ON productos (negocio_id)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE productos');
  }
}
