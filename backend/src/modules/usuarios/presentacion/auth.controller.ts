import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Inject,
  Post,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { CookieOptions, Response } from 'express';
import { Configuracion } from '../../../config/configuracion';
import { CONFIGURACION } from '../../../config/configuracion.module';
import { CerrarSesion } from '../aplicacion/cerrar-sesion';
import { IniciarSesion } from '../aplicacion/iniciar-sesion';
import { RegistrarUsuario } from '../aplicacion/registrar-usuario';
import { Actor } from '../dominio/actor';
import { RegistroDto } from './dto/registro.dto';
import { InicioSesionDto } from './dto/sesion.dto';
import { FiltroErroresDominio } from './filtro-errores-dominio';
import { GuardiaAutenticacion } from './guardia-autenticacion';
import { ActorActual, IdentificadorSesion, NOMBRE_COOKIE_SESION } from './solicitud-autenticada';

@Controller('auth')
@UseFilters(FiltroErroresDominio)
export class AuthController {
  private readonly opcionesCookie: CookieOptions;

  constructor(
    private readonly registrarUsuario: RegistrarUsuario,
    private readonly iniciarSesion: IniciarSesion,
    private readonly cerrarSesion: CerrarSesion,
    @Inject(CONFIGURACION) config: Configuracion,
  ) {
    // La cookie nunca es legible desde JavaScript; Secure se exige fuera del entorno local (RNF-12).
    this.opcionesCookie = {
      httpOnly: true,
      secure: !config.esLocal,
      sameSite: 'lax',
      path: '/',
    };
  }

  /** RF-01 · HU-01 */
  @Post('registro')
  @HttpCode(201)
  registro(@Body() dto: RegistroDto) {
    return this.registrarUsuario.ejecutar(dto);
  }

  /** RF-02 · HU-02 */
  @Post('sesion')
  @HttpCode(200)
  async iniciar(@Body() dto: InicioSesionDto, @Res({ passthrough: true }) respuesta: Response) {
    const { identificador, usuario } = await this.iniciarSesion.ejecutar(dto);
    respuesta.cookie(NOMBRE_COOKIE_SESION, identificador, this.opcionesCookie);
    return usuario;
  }

  /** RF-02 · HU-02 */
  @Delete('sesion')
  @HttpCode(204)
  @UseGuards(GuardiaAutenticacion)
  async cerrar(
    @ActorActual() actor: Actor,
    @IdentificadorSesion() identificador: string,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<void> {
    await this.cerrarSesion.ejecutar({ actor, identificador });
    respuesta.clearCookie(NOMBRE_COOKIE_SESION, this.opcionesCookie);
  }
}
