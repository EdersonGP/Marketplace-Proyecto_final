import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Solo nombre y teléfono. El correo y el rol no se declaran: con forbidNonWhitelisted,
 * enviarlos produce 400. Las reglas de contenido se validan en el dominio.
 */
export class PerfilDto {
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  nombreCompleto?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  telefono?: string | null;
}
