import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RequestMethod } from '@nestjs/common';
import { HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { ModulesContainer } from '@nestjs/core';
import Ajv, { ValidateFunction } from 'ajv';
import request from 'supertest';
import { parse } from 'yaml';
import { AplicacionDePrueba, crearAplicacion } from '../soporte/aplicacion';
import { NEGOCIO_VALIDO, crearVendedor, crearVendedorConNegocio } from '../soporte/negocios';
import { PRODUCTO_VALIDO } from '../soporte/productos';
import { crearUsuarioConSesion } from '../soporte/usuarios';

// QA-05 Interoperabilidad · docs/api/openapi.yaml frente a la API real (REST, HTTP, JSON)
const METODOS = ['get', 'post', 'put', 'patch', 'delete'] as const;
interface OperacionOpenApi {
  responses: Record<string, unknown>;
}
interface DocumentoOpenApi {
  paths: Record<string, Record<string, OperacionOpenApi | undefined>>;
  components: Record<string, unknown>;
}
const OPENAPI = parse(
  readFileSync(join(__dirname, '../../../../docs/api/openapi.yaml'), 'utf8'),
) as DocumentoOpenApi;

interface Operacion {
  metodo: string;
  ruta: string;
  exito: number;
}

function operacionesDocumentadas(): Operacion[] {
  const operaciones: Operacion[] = [];
  for (const [ruta, definicion] of Object.entries(OPENAPI.paths)) {
    for (const metodo of METODOS) {
      const operacion = definicion[metodo];
      if (!operacion) continue;
      const exito = Object.keys(operacion.responses)
        .map(Number)
        .filter((codigo) => codigo >= 200 && codigo < 300)
        .sort()[0];
      operaciones.push({ metodo: metodo.toUpperCase(), ruta, exito });
    }
  }
  return operaciones;
}

function operacionesReales(ctx: AplicacionDePrueba): Operacion[] {
  const operaciones: Operacion[] = [];
  for (const modulo of ctx.app.get(ModulesContainer).values()) {
    for (const envoltorio of modulo.controllers.values()) {
      const tipo = envoltorio.metatype;
      if (!tipo) continue;
      const base = Reflect.getMetadata(PATH_METADATA, tipo) as string | undefined;
      if (base === undefined || base.startsWith('prueba')) continue; // controlador del soporte de pruebas
      for (const nombre of Object.getOwnPropertyNames(tipo.prototype)) {
        const manejador = tipo.prototype[nombre];
        if (nombre === 'constructor' || typeof manejador !== 'function') continue;
        const metodo = Reflect.getMetadata(METHOD_METADATA, manejador) as number | undefined;
        if (metodo === undefined) continue;
        const subruta = (Reflect.getMetadata(PATH_METADATA, manejador) as string) ?? '';
        const ruta =
          '/' +
          [base, subruta]
            .join('/')
            .split('/')
            .filter(Boolean)
            .map((tramo) => (tramo.startsWith(':') ? `{${tramo.slice(1)}}` : tramo))
            .join('/');
        const verbo = RequestMethod[metodo];
        const codigo =
          (Reflect.getMetadata(HTTP_CODE_METADATA, manejador) as number | undefined) ??
          (verbo === 'POST' ? 201 : 200);
        operaciones.push({ metodo: verbo, ruta, exito: codigo });
      }
    }
  }
  return operaciones;
}

const clave = (o: Operacion) => `${o.metodo} ${o.ruta}`;

describe('Contrato OpenAPI frente a la API real (QA-05 Interoperabilidad)', () => {
  let ctx: AplicacionDePrueba;
  const ajv = new Ajv({ strict: false, allErrors: true });
  const validadores = new Map<string, ValidateFunction>();

  beforeAll(async () => {
    ctx = await crearAplicacion();
  });
  beforeEach(() => ctx.limpiar());
  afterAll(() => ctx.cerrar());

  const http = () => request(ctx.app.getHttpServer());

  /** Valida un cuerpo contra un esquema de components/schemas del OpenAPI. */
  function cumple(esquema: string, cuerpo: unknown): void {
    let validar = validadores.get(esquema);
    if (!validar) {
      validar = ajv.compile({
        $ref: `#/components/schemas/${esquema}`,
        components: OPENAPI.components,
      });
      validadores.set(esquema, validar);
    }
    const valido = validar(cuerpo);
    expect({ esquema, errores: validar.errors }).toEqual({
      esquema,
      errores: valido ? null : validar.errors,
    });
    expect(valido).toBe(true);
  }

  describe('rutas, métodos y códigos de éxito', () => {
    it('toda operación documentada existe en la API real', () => {
      const reales = new Set(operacionesReales(ctx).map(clave));

      const faltan = operacionesDocumentadas()
        .map(clave)
        .filter((c) => !reales.has(c));

      expect(faltan).toEqual([]);
    });

    it('toda operación real está documentada (el contrato no omite endpoints)', () => {
      const documentadas = new Set(operacionesDocumentadas().map(clave));

      const sinDocumentar = operacionesReales(ctx)
        .map(clave)
        .filter((c) => !documentadas.has(c));

      expect(sinDocumentar).toEqual([]);
    });

    it('el código de éxito documentado coincide con el real en cada operación', () => {
      const reales = new Map(operacionesReales(ctx).map((o) => [clave(o), o.exito]));

      const diferencias = operacionesDocumentadas()
        .filter((o) => reales.get(clave(o)) !== o.exito)
        .map((o) => ({ operacion: clave(o), documentado: o.exito, real: reales.get(clave(o)) }));

      expect(diferencias).toEqual([]);
    });

    it('el módulo Productos documenta exactamente sus 5 operaciones', () => {
      const productos = operacionesDocumentadas()
        .filter((o) => o.ruta.startsWith('/productos'))
        .map(clave)
        .sort();

      expect(productos).toEqual([
        'GET /productos/{id}',
        'PATCH /productos/{id}',
        'POST /productos',
        'PUT /productos/{id}/estado',
        'PUT /productos/{id}/publicacion',
      ]);
    });
  });

  describe('respuestas reales frente a los esquemas', () => {
    it('GET /salud → Salud', async () => {
      const res = await http().get('/salud').expect(200);

      cumple('Salud', res.body);
    });

    it('Usuarios: registro, sesión y perfil → UsuarioRegistrado, UsuarioSesion y Perfil', async () => {
      const registro = await http()
        .post('/auth/registro')
        .send({ correo: 'ana@ejemplo.com', contrasena: 'contrasena-valida', nombreCompleto: 'Ana' })
        .expect(201);
      cumple('UsuarioRegistrado', registro.body);
      const sesion = await http()
        .post('/auth/sesion')
        .send({ correo: 'ana@ejemplo.com', contrasena: 'contrasena-valida' })
        .expect(200);
      cumple('UsuarioSesion', sesion.body);
      const cookie = (sesion.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
      const perfil = await http().get('/usuarios/yo').set('Cookie', cookie).expect(200);
      cumple('Perfil', perfil.body);
    });

    it('Usuarios: cambiar rol → RolAsignado', async () => {
      const admin = await crearUsuarioConSesion(ctx, 'admin@ejemplo.com', 'ADMINISTRADOR');
      const otro = await crearUsuarioConSesion(ctx, 'otro@ejemplo.com');

      const res = await http()
        .put(`/usuarios/${otro.id}/rol`)
        .set('Cookie', admin.cookie)
        .send({ rol: 'NEGOCIO_VENDEDOR' })
        .expect(200);

      cumple('RolAsignado', res.body);
    });

    it('Negocios: registrar, consultar y gestionar → Negocio; no encontrado → Error', async () => {
      const vendedor = await crearVendedor(ctx, 'vendedor@ejemplo.com');
      const creado = await http()
        .post('/negocios')
        .set('Cookie', vendedor.cookie)
        .send(NEGOCIO_VALIDO)
        .expect(201);
      cumple('Negocio', creado.body);
      const id = creado.body.id;
      // Cada petición se construye al ejecutarla: supertest cierra el servidor al terminar la anterior.
      for (const construir of [
        () => http().get(`/negocios/${id}`).set('Cookie', vendedor.cookie),
        () =>
          http().patch(`/negocios/${id}`).set('Cookie', vendedor.cookie).send({ nombre: 'Nuevo' }),
        () =>
          http()
            .put(`/negocios/${id}/ubicacion`)
            .set('Cookie', vendedor.cookie)
            .send({ ubicacion: 'Av. 1' }),
        () =>
          http()
            .put(`/negocios/${id}/estado`)
            .set('Cookie', vendedor.cookie)
            .send({ estado: 'DESACTIVADO' }),
      ]) {
        const res = await construir().expect(200);
        cumple('Negocio', res.body);
      }
      const noExiste = await http()
        .get('/negocios/00000000-0000-4000-8000-000000000000')
        .set('Cookie', vendedor.cookie)
        .expect(404);
      cumple('Error', noExiste.body);
    });

    it('Productos: las 5 operaciones devuelven Producto con el código documentado', async () => {
      const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');
      const con = (peticion: request.Test) => peticion.set('Cookie', vendedor.cookie);

      const creado = await con(http().post('/productos')).send(PRODUCTO_VALIDO).expect(201);
      cumple('Producto', creado.body);
      const id = creado.body.id;
      const consultado = await con(http().get(`/productos/${id}`)).expect(200);
      cumple('Producto', consultado.body);
      const actualizado = await con(http().patch(`/productos/${id}`))
        .send({ nombre: 'Pan de centeno', precio: '9.9' })
        .expect(200);
      cumple('Producto', actualizado.body);
      const estado = await con(http().put(`/productos/${id}/estado`))
        .send({ estado: 'DESACTIVADO' })
        .expect(200);
      cumple('Producto', estado.body);
      const publicado = await con(http().put(`/productos/${id}/publicacion`))
        .send({ publicado: true })
        .expect(200);
      cumple('Producto', publicado.body);
      expect(publicado.body).toMatchObject({
        precio: '9.90',
        estado: 'DESACTIVADO',
        publicado: true,
      });
    });

    it('Productos: un producto sin precio ni descripción ni categoría cumple el esquema (campos null)', async () => {
      const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');

      const res = await http()
        .post('/productos')
        .set('Cookie', vendedor.cookie)
        .send({ nombre: 'Pan' })
        .expect(201);

      cumple('Producto', res.body);
      expect(res.body).toMatchObject({ precio: null, descripcion: null, categoria: null });
    });

    it('Productos: errores 400 (dominio y forma), 401 y 403 cumplen los esquemas de error', async () => {
      const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');
      const otro = await crearVendedorConNegocio(ctx, 'otro@ejemplo.com');
      const cliente = await crearUsuarioConSesion(ctx, 'cliente@ejemplo.com');

      const dominio = await http()
        .post('/productos')
        .set('Cookie', vendedor.cookie)
        .send({ nombre: ' ', precio: '0' })
        .expect(400);
      cumple('ErrorDatos', dominio.body);
      expect(dominio.body.errores).toEqual(expect.objectContaining({ nombre: expect.any(String) }));
      const forma = await http()
        .post('/productos')
        .set('Cookie', vendedor.cookie)
        .send({ nombre: 'Pan', negocioId: 'x' })
        .expect(400);
      cumple('ErrorDatos', forma.body);
      expect(Array.isArray(forma.body.errores)).toBe(true);
      const sinSesion = await http().post('/productos').send(PRODUCTO_VALIDO).expect(401);
      cumple('Error', sinSesion.body);
      const rol = await http()
        .post('/productos')
        .set('Cookie', cliente.cookie)
        .send(PRODUCTO_VALIDO)
        .expect(403);
      cumple('Error', rol.body);
      const ajeno = await http()
        .get('/productos/00000000-0000-4000-8000-000000000000')
        .set('Cookie', otro.cookie)
        .expect(403);
      cumple('Error', ajeno.body);
    });

    it('Productos: los códigos de error documentados son los únicos que devuelve cada operación', async () => {
      const vendedor = await crearVendedorConNegocio(ctx, 'vendedor@ejemplo.com');
      const id = '00000000-0000-4000-8000-000000000000';
      const documentados = (ruta: string, metodo: string): number[] =>
        Object.keys(OPENAPI.paths[ruta][metodo]!.responses).map(Number);

      const casos: [string, string, () => request.Test][] = [
        ['/productos', 'post', () => http().post('/productos').send({})],
        ['/productos/{id}', 'get', () => http().get(`/productos/${id}`)],
        ['/productos/{id}', 'patch', () => http().patch(`/productos/${id}`).send({ nombre: 'x' })],
        [
          '/productos/{id}/estado',
          'put',
          () => http().put(`/productos/${id}/estado`).send({ estado: 'ACTIVO' }),
        ],
        [
          '/productos/{id}/publicacion',
          'put',
          () => http().put(`/productos/${id}/publicacion`).send({ publicado: true }),
        ],
      ];
      for (const [ruta, metodo, construir] of casos) {
        const sin = await construir();
        expect(documentados(ruta, metodo)).toContain(sin.status); // 401 sin sesión
      }
      const res = await http().get(`/productos/${id}`).set('Cookie', vendedor.cookie);
      expect(documentados('/productos/{id}', 'get')).toContain(res.status); // 403
    });
  });
});
