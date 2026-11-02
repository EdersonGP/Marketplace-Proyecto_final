import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class InicioSesionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(320)
  correo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1024)
  contrasena: string;
}
