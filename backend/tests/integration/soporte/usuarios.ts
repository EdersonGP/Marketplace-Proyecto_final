import request from 'supertest';
import { AplicacionDePrueba } from './aplicacion';

export interface UsuarioDePrueba {
  id: string;
  correo: string;
  cookie: string;
}

/** Registra por la API pública, ajusta el rol directamente en la base e inicia sesión. */
export async function crearUsuarioConSesion(
  ctx: AplicacionDePrueba,
  correo: string,
  rol = 'CLIENTE',
): Promise<UsuarioDePrueba> {
  const http = () => request(ctx.app.getHttpServer());
  const contrasena = 'contrasena-valida';
  const registro = await http()
    .post('/auth/registro')
    .send({ correo, contrasena, nombreCompleto: `Usuario ${correo}` })
    .expect(201);
  if (rol !== 'CLIENTE') {
    await ctx.dataSource.query('UPDATE usuarios SET rol = $1 WHERE id = $2', [
      rol,
      registro.body.id,
    ]);
  }
  const sesion = await http().post('/auth/sesion').send({ correo, contrasena }).expect(200);
  const cookie = (sesion.headers['set-cookie'] as unknown as string[])
    .map((c) => c.split(';')[0])
    .find((c) => c.startsWith('sesion='))!;
  return { id: registro.body.id, correo, cookie };
}

export async function eventosDe(ctx: AplicacionDePrueba, tipo: string) {
  return ctx.dataSource.query(
    'SELECT * FROM eventos_seguridad WHERE tipo = $1 ORDER BY ocurrido_en, id',
    [tipo],
  );
}
