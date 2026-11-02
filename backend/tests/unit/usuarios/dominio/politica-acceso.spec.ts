import { Actor } from '../../../../src/modules/usuarios/dominio/actor';
import { Rol } from '../../../../src/modules/usuarios/dominio/rol';
import { MotivoRechazo } from '../../../../src/modules/usuarios/dominio/eventos-seguridad';
import {
  Operacion,
  PoliticaAcceso,
} from '../../../../src/modules/usuarios/dominio/politica-acceso';

const actor = (rol: Rol, usuarioId = 'u1', negocioId?: string): Actor => ({
  usuarioId,
  rol,
  negocioId,
});

describe('PoliticaAcceso', () => {
  describe('sin autenticar', () => {
    it.each(Object.values(Operacion))('rechaza %s con motivo SIN_SESION', (operacion) => {
      expect(PoliticaAcceso.permitir(null, operacion, { usuarioId: 'u1' })).toEqual({
        permitido: false,
        motivo: MotivoRechazo.SIN_SESION,
      });
      expect(PoliticaAcceso.permitir(undefined, operacion)).toEqual({
        permitido: false,
        motivo: MotivoRechazo.SIN_SESION,
      });
    });
  });

  describe('cerrar sesión, consultar y modificar perfil propios', () => {
    const operaciones = [
      Operacion.CERRAR_SESION,
      Operacion.CONSULTAR_PERFIL,
      Operacion.MODIFICAR_PERFIL,
    ];

    it.each(
      operaciones.flatMap((operacion) =>
        Object.values(Rol).map((rol) => [operacion, rol] as const),
      ),
    )('%s: permite al rol %s sobre su propio recurso', (operacion, rol) => {
      expect(PoliticaAcceso.permitir(actor(rol), operacion, { usuarioId: 'u1' })).toEqual({
        permitido: true,
      });
    });

    it.each(
      operaciones.flatMap((operacion) =>
        Object.values(Rol).map((rol) => [operacion, rol] as const),
      ),
    )('%s: rechaza al rol %s sobre el recurso de otro usuario (PERTENENCIA)', (operacion, rol) => {
      expect(PoliticaAcceso.permitir(actor(rol), operacion, { usuarioId: 'otro' })).toEqual({
        permitido: false,
        motivo: MotivoRechazo.PERTENENCIA,
      });
    });

    it('rechaza cuando el recurso no indica propietario', () => {
      expect(PoliticaAcceso.permitir(actor(Rol.CLIENTE), Operacion.CONSULTAR_PERFIL, {})).toEqual({
        permitido: false,
        motivo: MotivoRechazo.PERTENENCIA,
      });
    });
  });

  describe('regla de pertenencia por negocio', () => {
    it('rechaza a un Negocio/Vendedor del negocio X sobre un recurso del negocio Y', () => {
      const decision = PoliticaAcceso.permitir(
        actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'),
        Operacion.CONSULTAR_PERFIL,
        { usuarioId: 'u1', negocioId: 'Y' },
      );
      expect(decision).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
    });

    it('permite a un Negocio/Vendedor del negocio X sobre un recurso del negocio X', () => {
      const decision = PoliticaAcceso.permitir(
        actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'),
        Operacion.CONSULTAR_PERFIL,
        { usuarioId: 'u1', negocioId: 'X' },
      );
      expect(decision).toEqual({ permitido: true });
    });

    it('rechaza a un Negocio/Vendedor sin negocio asignado sobre un recurso de un negocio', () => {
      const decision = PoliticaAcceso.permitir(
        actor(Rol.NEGOCIO_VENDEDOR, 'u1'),
        Operacion.CONSULTAR_PERFIL,
        { usuarioId: 'u1', negocioId: 'Y' },
      );
      expect(decision).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
    });
  });

  describe('cambiar el rol de un usuario', () => {
    it('permite a un Administrador sobre otro usuario', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.ADMINISTRADOR), Operacion.CAMBIAR_ROL, {
          usuarioId: 'otro',
        }),
      ).toEqual({ permitido: true });
    });

    it.each([Rol.CLIENTE, Rol.NEGOCIO_VENDEDOR, Rol.REPARTIDOR])(
      'rechaza al rol %s con motivo ROL',
      (rol) => {
        expect(
          PoliticaAcceso.permitir(actor(rol), Operacion.CAMBIAR_ROL, { usuarioId: 'otro' }),
        ).toEqual({ permitido: false, motivo: MotivoRechazo.ROL });
      },
    );

    it('rechaza a un Administrador sobre sí mismo con motivo ROL', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.ADMINISTRADOR), Operacion.CAMBIAR_ROL, {
          usuarioId: 'u1',
        }),
      ).toEqual({ permitido: false, motivo: MotivoRechazo.ROL });
    });
  });
});
