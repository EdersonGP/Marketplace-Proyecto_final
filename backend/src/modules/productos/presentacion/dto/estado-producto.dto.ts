import { IsString } from 'class-validator';

/** El valor (ACTIVO o DESACTIVADO) se valida en el dominio; aquí solo la forma. */
export class EstadoProductoDto {
  @IsString()
  estado: string;
}
