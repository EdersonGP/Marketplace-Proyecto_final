import { IsBoolean } from 'class-validator';

/** `publicado` es obligatorio y booleano; la regla «publicar exige precio» es del dominio. */
export class PublicacionProductoDto {
  @IsBoolean()
  publicado: boolean;
}
