import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Solo valida la forma. Las reglas de negocio (nombre obligatorio, largos) viven en el dominio.
 * No declara `estado`, `ubicacion`, `responsableId` ni `id`: con forbidNonWhitelisted, enviarlos
 * produce 400 (el estado inicial siempre es ACTIVO y el responsable es el usuario de la sesión).
 */
export class RegistroNegocioDto {
  @IsString()
  @MaxLength(2000)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  descripcion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  categoria?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  horarioAtencion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  contacto?: string | null;
}
