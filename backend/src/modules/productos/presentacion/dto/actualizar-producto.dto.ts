import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Cualquier subconjunto de la información del producto. Un campo opcional enviado vacío o null queda
 * sin dato (`precio: null` quita el precio); la validación de contenido es del dominio. No declara
 * estado, publicado ni negocioId: enviarlos produce 400.
 */
export class ActualizarProductoDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  nombre?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  descripcion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoria?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  precio?: string | null;
}
