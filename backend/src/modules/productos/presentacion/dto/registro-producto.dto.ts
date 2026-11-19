import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Solo valida la forma. Las reglas de negocio (nombre obligatorio, largos, categorías, precio) viven
 * en el dominio. No declara `negocioId`, `estado`, `publicado` ni `id`: con forbidNonWhitelisted,
 * enviarlos produce 400 (el negocio sale de la sesión y el producto nace activo y no publicado).
 * El precio se envía como cadena decimal, p. ej. "12.50" (research.md §4).
 */
export class RegistroProductoDto {
  @IsString()
  @MaxLength(2000)
  nombre: string;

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
