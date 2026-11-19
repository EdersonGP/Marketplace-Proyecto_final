# Diagramas de arquitectura

Los diagramas representan **el sistema real**: lo implementado se dibuja como tal y lo que solo existe como diseño se marca como **PLANIFICADO** (nodos grises, bordes discontinuos). Ningún diagrama presenta como existente algo que no está en el código.

## Índice

| # | Diagrama | Nivel / tipo | Estado | Responde a |
|---|----------|--------------|--------|------------|
| 1 | [Contexto](01-diagrama-contexto.md) | C4 nivel 1 | Vigente | ¿Quién usa el sistema y con qué sistemas externos se relaciona? |
| 2 | [Contenedores](02-diagrama-contenedores.md) | C4 nivel 2 | Vigente | ¿Qué piezas y qué módulos tiene el backend hoy? |
| 3 | [Componentes de Productos](07-componentes-productos.md) | C4 nivel 3 | **Implementado** | ¿Cómo está construido el módulo Productos? |
| 3A–3C | [Pedidos](03-diagrama-componentes-pedidos.md), [Inventario](04-diagrama-componentes-inventario.md), [Delivery](05-diagrama-componentes-delivery.md) | C4 nivel 3 conceptual | **PLANIFICADO** | Diseño de módulos futuros (no hay código) |
| 4 | [Clean Architecture](06-clean-architecture.md) | Estructura interna | Vigente | ¿Cómo se organiza cada módulo y hacia dónde apuntan las dependencias? |
| 5 | [Secuencia: registrar un producto](08-secuencia-registro-producto.md) | Secuencia | Vigente | ¿Qué ocurre al llamar `POST /productos`? |
| 6 | [Flujo de seguridad](09-flujo-seguridad.md) | Flujo de decisión | Vigente | ¿Cómo se decide 401, 403 o éxito? |
| 7 | [Pruebas, medición y evidencia](10-flujo-pruebas-y-calidad.md) | Flujo de calidad | Vigente | ¿Cómo se llega del código a la evidencia de calidad? |

Se escriben en Mermaid y se renderizan en GitHub y en la vista previa de VS Code. C4 se representa con diagramas de flujo de Mermaid (títulos `[Persona]`, `[Sistema]`, `[Contenedor]`) para tener control sobre el diseño y el estado de cada elemento.

## Leyenda común

| Estilo | Significado |
|--------|-------------|
| Relleno azul / verde / ámbar / lila, borde continuo | Elemento **implementado** (el color distingue la capa en los diagramas de componentes) |
| Relleno gris, borde discontinuo, texto **PLANIFICADO** | Diseño futuro, no existe en el código |
| Flecha continua | Dependencia o interacción que existe hoy |
| Flecha discontinua | Interacción futura, o «implementa la interfaz» en los diagramas de componentes |

## Nomenclatura única

Cada concepto se llama igual en **todos** los diagramas, en el código y en los documentos.

| Nombre en los diagramas | Directorio / clase en el código | Nombre oficial en el SDD |
|-------------------------|---------------------------------|--------------------------|
| **Usuarios** | `backend/src/modules/usuarios/` | Usuarios y autenticación (§10.1) |
| **Negocios** | `backend/src/modules/negocios/` | Negocios (§10.2) |
| **Productos** | `backend/src/modules/productos/` | Productos y catálogo (§10.3), parte de *gestión* |
| **Catálogo** | *(no existe)* | Productos y catálogo (§10.10), parte de *consulta* — PLANIFICADO |
| **Auditoría** | `backend/src/modules/auditoria/` | Auditoría |
| `PoliticaAcceso` | `usuarios/dominio/politica-acceso.ts` | política de acceso (ADR-006) |
| `ObtenerNegocioDelResponsable` | `negocios/aplicacion/obtener-negocio-del-responsable.ts` | contrato público de Negocios |
| `RegistroEventosSeguridad` | `auditoria/aplicacion/puertos/registro-eventos-seguridad.ts` | registro de eventos de seguridad |
| `RegistrarProducto`, `ConsultarProducto`, `ActualizarProducto`, `CambiarEstadoProducto`, `CambiarPublicacionProducto` | `productos/aplicacion/*.ts` | casos de uso de HU-09 a HU-12 |
| `ProductoRepositorio`, `NegocioDelActor`, `Reloj` | `productos/aplicacion/puertos/` | puertos |
| `Producto`, `Precio`, `CategoriaProducto`, `EstadoProducto` | `productos/dominio/` | entidad y valores del dominio |
| `ProductoRepositorioTypeorm`, `ProductoEntidad`, `NegocioDelActorNegocios`, `RelojSistema` | `productos/infraestructura/` | adaptadores |
| `ProductosController` | `productos/presentacion/productos.controller.ts` | controlador REST |

## Estado de implementación de las decisiones (ADR)

Un ADR «Aceptada» es una **decisión**; no implica que ya esté implementada.

| ADR | Decisión | Implementación |
|-----|----------|----------------|
| [ADR-001](../decisiones/ADR-001-monolito-modular.md) | Monolito Modular | **Implementada** (4 de 12 módulos: Usuarios, Negocios, Productos, Auditoría) |
| [ADR-002](../decisiones/ADR-002-clean-architecture.md) | Clean Architecture | **Implementada** en los 4 módulos, verificada por ESLint |
| [ADR-003](../decisiones/ADR-003-consistencia-inventario.md) | Consistencia del inventario | PLANIFICADA (módulo Inventario) |
| [ADR-004](../decisiones/ADR-004-integracion-pagos.md) | Integración de pagos | PLANIFICADA |
| [ADR-005](../decisiones/ADR-005-estrategia-cache.md) | Caché selectiva | PLANIFICADA; Productos (gestión) no usa caché |
| [ADR-006](../decisiones/ADR-006-autenticacion-autorizacion.md) | Autenticación y autorización por roles | **Implementada** (Usuarios, Negocios, Productos) |
| [ADR-007](../decisiones/ADR-007-pedidos-multivendedor.md) | Pedidos multivendedor | PLANIFICADA |
| [ADR-008](../decisiones/ADR-008-delivery.md) | Delivery | PLANIFICADA |
| [ADR-009](../decisiones/ADR-009-stack-tecnologico-y-sesion.md) | Stack tecnológico y sesión | **Implementada** |

## Cómo se mantienen alineados con el código

`backend/tests/unit/documentacion/diagramas.spec.ts` (se ejecuta con `npm run test:unit`) comprueba que:

1. los módulos marcados como implementados en el diagrama de contenedores son exactamente los directorios de `backend/src/modules/`, y los planificados no existen como directorio;
2. cada componente nombrado en el diagrama de componentes de Productos existe en el código;
3. los endpoints del diagrama de secuencia y de la tabla de responsabilidades existen en el contrato OpenAPI.

Si un componente cambia de nombre, esa prueba falla hasta que se actualicen los diagramas.
