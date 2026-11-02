import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Solo valida la forma de la solicitud. Las reglas de negocio (formato de correo, largo de la
 * contraseña, etc.) viven en el dominio. Sin campo `rol`: con forbidNonWhitelisted, enviarlo
 * produce 400 y el rol nunca proviene del registro público (FR-014).
 */
export class RegistroDto {
  @IsString()
  @MaxLength(320)
  correo: string;

  @IsString()
  @MaxLength(1024)
  contrasena: string;

  @IsString()
  @MaxLength(1024)
  nombreCompleto: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  telefono?: string;
}
