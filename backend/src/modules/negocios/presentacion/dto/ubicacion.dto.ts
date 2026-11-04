import { IsString, MaxLength, ValidateIf } from 'class-validator';

/** La clave `ubicacion` es obligatoria; null (o texto vacío) elimina la ubicación. */
export class UbicacionDto {
  @ValidateIf((dto: UbicacionDto) => dto.ubicacion !== null)
  @IsString()
  @MaxLength(5000)
  ubicacion: string | null;
}
