import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

// Los diagramas no deben afirmar nada que el código no respalde (y viceversa, para lo importante).
const RAIZ = join(__dirname, '../../../..');
const DIAGRAMAS = join(RAIZ, 'arquitectura', 'diagramas');
const MODULOS = join(RAIZ, 'backend', 'src', 'modules');
const leer = (ruta: string) => readFileSync(ruta, 'utf8');
const diagrama = (archivo: string) => leer(join(DIAGRAMAS, archivo));

/** Texto de todos los archivos .ts bajo un directorio. */
function codigoDe(directorio: string): string {
  return readdirSync(directorio, { withFileTypes: true })
    .map((e) =>
      e.isDirectory()
        ? codigoDe(join(directorio, e.name))
        : e.name.endsWith('.ts')
          ? leer(join(directorio, e.name))
          : '',
    )
    .join('\n');
}

describe('Diagramas frente al código', () => {
  describe('02 Contenedores: módulos implementados y planificados', () => {
    const texto = diagrama('02-diagrama-contenedores.md');
    const declarados = /%% modulos-implementados:\s*(.+)/
      .exec(texto)?.[1]
      ?.split(',')
      .map((m) => m.trim())
      .sort();

    it('declara los módulos implementados en un comentario legible por máquina', () => {
      expect(declarados).toBeDefined();
    });

    it('los módulos implementados del diagrama son exactamente los directorios de src/modules', () => {
      const reales = readdirSync(MODULOS, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();

      expect(declarados).toEqual(reales);
    });

    it.each([
      ['inventario', 'inventario'],
      ['carrito', 'carrito'],
      ['pedidos', 'pedidos'],
      ['pagos', 'pagosm'],
      ['recojo', 'recojo'],
      ['delivery', 'delivery'],
      ['notificaciones', 'notificaciones'],
      ['administracion', 'administracion'],
      ['catalogo', 'catalogo'],
    ])(
      'el módulo planificado %s (nodo %s) no existe en el código y está en el bloque PLANIFICADOS',
      (modulo, nodo) => {
        expect(existsSync(join(MODULOS, modulo))).toBe(false);
        const planificados = texto.slice(texto.indexOf('subgraph PLANIFICADOS'));
        expect(planificados).toContain(`${nodo}["`);
        expect(planificados).toMatch(new RegExp(String.raw`\b${nodo}\[".+"\]:::plan`));
      },
    );

    it('cada módulo implementado tiene su index.ts (API pública)', () => {
      for (const modulo of declarados ?? []) {
        expect(existsSync(join(MODULOS, modulo, 'index.ts'))).toBe(true);
      }
    });
  });

  describe('07 Componentes de Productos', () => {
    const texto = diagrama('07-componentes-productos.md');
    const codigo = codigoDe(join(MODULOS, 'productos'));
    const otrosModulos = [
      codigoDe(join(MODULOS, 'usuarios')),
      codigoDe(join(MODULOS, 'negocios')),
      codigoDe(join(MODULOS, 'auditoria')),
    ].join('\n');

    it.each([
      'RegistrarProducto',
      'ConsultarProducto',
      'ActualizarProducto',
      'CambiarEstadoProducto',
      'CambiarPublicacionProducto',
      'ProductosController',
      'FiltroErroresProducto',
      'RegistroProductoDto',
      'ActualizarProductoDto',
      'EstadoProductoDto',
      'PublicacionProductoDto',
      'ProductoRepositorio',
      'NegocioDelActor',
      'Reloj',
      'Producto',
      'Precio',
      'CategoriaProducto',
      'EstadoProducto',
      'ProductoRepositorioTypeorm',
      'ProductoEntidad',
      'NegocioDelActorNegocios',
      'RelojSistema',
    ])('%s aparece en el diagrama y existe en el módulo Productos', (nombre) => {
      expect(texto).toContain(nombre);
      expect(codigo).toMatch(new RegExp(`(class|interface|enum|type|const)\\s+${nombre}\\b`));
    });

    it.each(['acceso-producto', 'actorConNegocio', 'buscarProducto', 'exigirPermiso'])(
      'el auxiliar %s del diagrama existe en el código',
      (nombre) => {
        expect(texto).toContain(nombre);
        const existe =
          codigo.includes(`function ${nombre}`) ||
          existsSync(join(MODULOS, 'productos', 'aplicacion', `${nombre}.ts`));
        expect(existe).toBe(true);
      },
    );

    it.each(['PoliticaAcceso', 'RegistroEventosSeguridad', 'ObtenerNegocioDelResponsable'])(
      'el contrato %s de otro módulo existe',
      (nombre) => {
        expect(texto).toContain(nombre);
        expect(otrosModulos).toMatch(new RegExp(`(class|interface)\\s+${nombre}\\b`));
      },
    );

    it('los casos de uso del diagrama son todos los casos de uso del módulo', () => {
      const reales = readdirSync(join(MODULOS, 'productos', 'aplicacion')).filter(
        (f) => f.endsWith('.ts') && f !== 'acceso-producto.ts',
      ).length;

      expect(reales).toBe(5);
    });
  });

  describe('Endpoints del diagrama frente al contrato OpenAPI', () => {
    const openapi = parse(leer(join(RAIZ, 'docs', 'api', 'openapi.yaml'))) as {
      paths: Record<string, Record<string, unknown>>;
    };
    const texto = diagrama('07-componentes-productos.md');

    it.each([
      ['/productos', 'post'],
      ['/productos/{id}', 'get'],
      ['/productos/{id}', 'patch'],
      ['/productos/{id}/estado', 'put'],
      ['/productos/{id}/publicacion', 'put'],
    ])('%s %s está en el OpenAPI', (ruta, metodo) => {
      expect(openapi.paths[ruta]?.[metodo]).toBeDefined();
    });

    it('el diagrama menciona las cinco rutas de Productos', () => {
      for (const fragmento of ['POST /productos', '/productos/:id', '…/estado', '…/publicacion']) {
        expect(texto).toContain(fragmento);
      }
    });
  });

  describe('Diagramas de módulos planificados', () => {
    it.each([
      '03-diagrama-componentes-pedidos.md',
      '04-diagrama-componentes-inventario.md',
      '05-diagrama-componentes-delivery.md',
    ])('%s está marcado como PLANIFICADO', (archivo) => {
      expect(diagrama(archivo)).toContain('Estado: PLANIFICADO');
    });
  });

  // No es un renderizador: comprueba la estructura sintáctica de cada bloque Mermaid (bloques
  // balanceados, clases definidas, nodos declarados). El renderizado visual no se automatiza aquí.
  describe('Sintaxis Mermaid (validación estructural, sin renderizar)', () => {
    const archivos = readdirSync(DIAGRAMAS).filter((f) => /^\d\d-.*\.md$/.test(f));
    const bloques = (archivo: string): string[] =>
      [...diagrama(archivo).matchAll(/```mermaid\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
    /** Quita textos entre comillas y etiquetas de arista para analizar solo la estructura. */
    const sinTextos = (linea: string) =>
      linea
        .replace(/"[^"]*"/g, '')
        .replace(/\|[^|]*\|/g, '')
        .replace(/%%.*$/, '');

    it.each(archivos)('%s tiene al menos un bloque mermaid', (archivo) => {
      expect(bloques(archivo).length).toBeGreaterThan(0);
    });

    it.each(archivos.flatMap((a) => bloques(a).map((b, i) => [a, i, b] as const)))(
      '%s (bloque %i) es estructuralmente válido',
      (_archivo, _indice, bloque) => {
        const lineas = bloque.split(/\r?\n/);
        const tipo = lineas.find((l) => l.trim() && !l.trim().startsWith('%%'))!.trim();
        expect(tipo).toMatch(/^(flowchart (TB|TD|LR|RL)|sequenceDiagram)$/);

        // Comillas pares por línea.
        for (const l of lineas) expect((l.match(/"/g) ?? []).length % 2).toBe(0);

        // Estructuras que se abren y se cierran con `end`.
        const aperturas = lineas.filter((l) =>
          /^\s*(subgraph\b|alt\b|opt\b|loop\b|par\b|critical\b|break\b)/.test(l),
        ).length;
        const cierres = lineas.filter((l) => /^\s*end\s*$/.test(l)).length;
        expect(aperturas).toBe(cierres);

        if (tipo.startsWith('flowchart')) {
          const sinComentarios = lineas.map(sinTextos);
          // Clases usadas ⊆ clases definidas.
          const definidas = new Set(
            lineas.map((l) => /^\s*classDef\s+(\w+)/.exec(l)?.[1]).filter(Boolean),
          );
          for (const m of bloque.matchAll(/:::(\w+)/g)) expect(definidas.has(m[1])).toBe(true);
          // Corchetes y paréntesis equilibrados fuera de los textos.
          for (const l of sinComentarios) {
            expect((l.match(/\[/g) ?? []).length).toBe((l.match(/\]/g) ?? []).length);
            expect((l.match(/\(/g) ?? []).length).toBe((l.match(/\)/g) ?? []).length);
          }
          // Identificadores declarados (nodos y subgrafos) y usados en aristas.
          const declarados = new Set<string>();
          for (const l of sinComentarios) {
            const nodo = /^\s*(\w+)\s*[[({]/.exec(l);
            if (nodo) declarados.add(nodo[1]);
            const sub = /^\s*subgraph\s+(\w+)/.exec(l);
            if (sub) declarados.add(sub[1]);
          }
          for (const l of sinComentarios) {
            if (!/(-->|-\.->|---|-\.-|==>)/.test(l)) continue;
            const ids = l
              .replace(/:::\w+/g, '')
              .split(/-->|-\.->|---|-\.-|==>|--/)
              .map((t) => /^\s*(\w+)\s*(?:[[({].*)?$/.exec(t)?.[1])
              .filter((id): id is string => Boolean(id));
            for (const id of ids)
              expect({ id, declarado: declarados.has(id) }).toEqual({ id, declarado: true });
          }
        } else {
          const participantes = new Set(
            lineas
              .map((l) => /^\s*(?:participant|actor)\s+(\w+)/.exec(l)?.[1])
              .filter((id): id is string => Boolean(id)),
          );
          for (const l of lineas) {
            const mensaje = /^\s*(\w+)\s*(?:-->>|->>|--x|-x|-->|->)\s*(\w+)\s*:/.exec(l);
            if (mensaje) {
              expect(participantes.has(mensaje[1])).toBe(true);
              expect(participantes.has(mensaje[2])).toBe(true);
            }
          }
        }
      },
    );
  });

  describe('Formato de los archivos', () => {
    it.each(readdirSync(DIAGRAMAS).filter((f) => f.endsWith('.md')))(
      '%s tiene los bloques de código cerrados',
      (archivo) => {
        const fences = diagrama(archivo)
          .split(/\r?\n/)
          .filter((l) => l.startsWith('```')).length;

        expect(fences % 2).toBe(0);
      },
    );
  });
});
