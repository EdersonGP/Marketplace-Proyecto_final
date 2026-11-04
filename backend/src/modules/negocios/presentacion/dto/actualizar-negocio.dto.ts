import { IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Cualquier subconjunto de la información del negocio. Un campo opcional enviado vacío o null queda
 * sin dato (la validación de contenido es del dominio). No declara ubicacion, estado ni
 * responsableId: enviarlos produce 400.
 */
export class ActualizarNegocioDto {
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
