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

// Funcionalidad 002 · HU-05 a HU-08 · FR-010, FR-013, FR-014, SC-002, SC-003
describe('PoliticaAcceso: operaciones de negocio', () => {
  const OPERACIONES_DE_NEGOCIO = [
    Operacion.REGISTRAR_NEGOCIO,
    Operacion.ACTUALIZAR_NEGOCIO,
    Operacion.CAMBIAR_ESTADO_NEGOCIO,
    Operacion.CONSULTAR_NEGOCIO,
  ];

  it.each(OPERACIONES_DE_NEGOCIO)('%s sin actor se rechaza con SIN_SESION', (operacion) => {
    expect(PoliticaAcceso.permitir(null, operacion, { negocioId: 'X' })).toEqual({
      permitido: false,
      motivo: MotivoRechazo.SIN_SESION,
    });
    expect(PoliticaAcceso.permitir(undefined, operacion)).toEqual({
      permitido: false,
      motivo: MotivoRechazo.SIN_SESION,
    });
  });

  describe('REGISTRAR_NEGOCIO', () => {
    it('permite a un Negocio/Vendedor', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR), Operacion.REGISTRAR_NEGOCIO),
      ).toEqual({
        permitido: true,
      });
    });

    it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
      'rechaza al rol %s con ROL',
      (rol) => {
        expect(PoliticaAcceso.permitir(actor(rol), Operacion.REGISTRAR_NEGOCIO)).toEqual({
          permitido: false,
          motivo: MotivoRechazo.ROL,
        });
      },
    );
  });

  describe.each([Operacion.ACTUALIZAR_NEGOCIO, Operacion.CAMBIAR_ESTADO_NEGOCIO])(
    '%s',
    (operacion) => {
      it('permite al Negocio/Vendedor sobre su propio negocio', () => {
        expect(
          PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), operacion, {
            negocioId: 'X',
          }),
        ).toEqual({ permitido: true });
      });

      it('rechaza con PERTENENCIA al responsable del negocio X sobre el negocio Y', () => {
        expect(
          PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), operacion, {
            negocioId: 'Y',
          }),
        ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
      });

      it('rechaza con PERTENENCIA a un Negocio/Vendedor que aún no tiene negocio', () => {
        expect(
          PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR), operacion, { negocioId: 'Y' }),
        ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
      });

      it('rechaza con PERTENENCIA cuando el recurso no indica negocio', () => {
        expect(
          PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), operacion, {}),
        ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
      });

      it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
        'rechaza al rol %s con ROL',
        (rol) => {
          expect(
            PoliticaAcceso.permitir(actor(rol, 'u1', 'X'), operacion, { negocioId: 'X' }),
          ).toEqual({ permitido: false, motivo: MotivoRechazo.ROL });
        },
      );
    },
  );

  describe('CONSULTAR_NEGOCIO', () => {
    it.each(Object.values(Rol))('permite al rol %s sobre cualquier negocio', (rol) => {
      expect(
        PoliticaAcceso.permitir(actor(rol, 'u1'), Operacion.CONSULTAR_NEGOCIO, { negocioId: 'Y' }),
      ).toEqual({ permitido: true });
    });

    it('permite a un Negocio/Vendedor con su negocio X consultar el negocio Y (exenta de pertenencia)', () => {
      expect(
        PoliticaAcceso.permitir(
          actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'),
          Operacion.CONSULTAR_NEGOCIO,
          {
            negocioId: 'Y',
          },
        ),
      ).toEqual({ permitido: true });
    });
  });

  it('la regla genérica de pertenencia de la funcionalidad 001 sigue aplicando fuera de la consulta', () => {
    expect(
      PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), Operacion.CONSULTAR_PERFIL, {
        usuarioId: 'u1',
        negocioId: 'Y',
      }),
    ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
  });
});

// Funcionalidad 003 · HU-09 a HU-12 · FR-014, FR-015, SC-002, SC-003
describe('PoliticaAcceso: operaciones de producto', () => {
  const OPERACIONES_SOBRE_PRODUCTO_EXISTENTE = [
    Operacion.ACTUALIZAR_PRODUCTO,
    Operacion.CAMBIAR_ESTADO_PRODUCTO,
    Operacion.CAMBIAR_PUBLICACION_PRODUCTO,
    Operacion.CONSULTAR_PRODUCTO,
  ];
  const TODAS = [Operacion.REGISTRAR_PRODUCTO, ...OPERACIONES_SOBRE_PRODUCTO_EXISTENTE];

  it.each(TODAS)('%s sin actor se rechaza con SIN_SESION', (operacion) => {
    expect(PoliticaAcceso.permitir(null, operacion, { negocioId: 'X' })).toEqual({
      permitido: false,
      motivo: MotivoRechazo.SIN_SESION,
    });
    expect(PoliticaAcceso.permitir(undefined, operacion)).toEqual({
      permitido: false,
      motivo: MotivoRechazo.SIN_SESION,
    });
  });

  describe('REGISTRAR_PRODUCTO', () => {
    it('permite a un Negocio/Vendedor que tiene negocio propio', () => {
      expect(
        PoliticaAcceso.permitir(
          actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'),
          Operacion.REGISTRAR_PRODUCTO,
        ),
      ).toEqual({ permitido: true });
    });

    it('rechaza con PERTENENCIA a un Negocio/Vendedor sin negocio (A-10)', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR), Operacion.REGISTRAR_PRODUCTO),
      ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
    });

    it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
      'rechaza al rol %s con ROL',
      (rol) => {
        expect(
          PoliticaAcceso.permitir(actor(rol, 'u1', 'X'), Operacion.REGISTRAR_PRODUCTO),
        ).toEqual({ permitido: false, motivo: MotivoRechazo.ROL });
      },
    );
  });

  describe.each(OPERACIONES_SOBRE_PRODUCTO_EXISTENTE)('%s', (operacion) => {
    it('permite al Negocio/Vendedor sobre un producto de su negocio', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), operacion, {
          negocioId: 'X',
        }),
      ).toEqual({ permitido: true });
    });

    it('rechaza con PERTENENCIA sobre un producto del negocio Y', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), operacion, {
          negocioId: 'Y',
        }),
      ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
    });

    it('rechaza con PERTENENCIA a un Negocio/Vendedor sin negocio', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR), operacion, { negocioId: 'Y' }),
      ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
    });

    it('rechaza con PERTENENCIA cuando el producto no existe (el recurso no indica negocio)', () => {
      expect(
        PoliticaAcceso.permitir(actor(Rol.NEGOCIO_VENDEDOR, 'u1', 'X'), operacion, {}),
      ).toEqual({ permitido: false, motivo: MotivoRechazo.PERTENENCIA });
    });

    it.each([Rol.CLIENTE, Rol.REPARTIDOR, Rol.ADMINISTRADOR])(
      'rechaza al rol %s con ROL',
      (rol) => {
        expect(
          PoliticaAcceso.permitir(actor(rol, 'u1', 'X'), operacion, { negocioId: 'X' }),
        ).toEqual({ permitido: false, motivo: MotivoRechazo.ROL });
      },
    );
  });
});
