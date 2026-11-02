import { IsString } from 'class-validator';

/** El valor del rol se valida en el dominio (400 con el campo a corregir). */
export class CambiarRolDto {
  @IsString()
  rol: string;
}
