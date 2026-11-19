# Marketplace Multivendedor

Sistema de comercio electrónico multivendedor para el curso **Arquitectura de Software [IS-488]**. Se desarrolla siguiendo la cadena del curso:

```text
requisitos → atributos de calidad → drivers → decisiones (ADR) → estilo y tácticas
          → implementación → pruebas → medición → evidencia
```

**Arquitectura**: Monolito Modular (ADR-001) con Clean Architecture dentro de cada módulo (ADR-002); backend TypeScript + NestJS sobre PostgreSQL (ADR-009).

## Estado actual

| Módulo | Estado | Especificación |
|--------|--------|----------------|
| Usuarios y autenticación | Implementado | [specs/001](specs/001-usuarios-autenticacion-roles/spec.md) |
| Negocios | Implementado | [specs/002](specs/002-gestion-negocios/spec.md) |
| Productos (gestión) | Implementado | [specs/003](specs/003-gestion-productos/spec.md) |
| Auditoría (eventos de seguridad) | Implementado | dentro de 001 |
| Catálogo, Inventario, Carrito, Pedidos, Pagos, Recojo, Delivery, Notificaciones, Administración | **PLANIFICADO** | [SDD](docs/SDD/SDD.md) |
| Aplicación web / PWA | **PLANIFICADO** | — |

Lo planificado figura así en todos los diagramas; nada de eso existe todavía en el código.

## Mapa del repositorio

| Carpeta | Contenido |
|---------|-----------|
| [docs/propuesta/](docs/propuesta/01-descripcion-y-alcance.md) · [requisitos/](requisitos/03-requisitos-funcionales.md) · [analisis-del-sistema/](analisis-del-sistema/01-historias-de-usuario.md) | Propuesta, requisitos funcionales y de calidad, drivers, historias de usuario |
| [docs/SDD/SDD.md](docs/SDD/SDD.md) | Documento de diseño de software (arquitectura, tácticas, trazabilidad) |
| [arquitectura/](arquitectura/diagramas/README.md) | Estilo, enfoque, [ADR](arquitectura/decisiones/) y [diagramas](arquitectura/diagramas/README.md) (C4, componentes, secuencia, seguridad, calidad) |
| [specs/](specs/) | Una carpeta por funcionalidad: `spec`, `plan`, `research`, `data-model`, `contracts`, `quickstart`, `tasks` |
| [backend/](backend/package.json) | Código (`src/modules/`), migraciones, pruebas (`tests/unit`, `integration`, `concurrency`, `performance`) y scripts |
| [docs/api/](docs/api/openapi.yaml) | Contrato OpenAPI y colección Postman |
| [docs/calidad/](docs/calidad/atributos-de-calidad.md) | Atributos de calidad medibles, herramientas y trazabilidad extremo a extremo |
| [reports/quality/](reports/quality/README.md) | Evidencias reales de calidad (cobertura, lint, contrato, resultados de pruebas) |
| `.specify/` y `.claude/skills/` | Flujo de trabajo guiado por especificaciones (Spec Kit) |

## Cómo empezar

La guía reproducible (instalación, base de datos, migraciones, ejecución, pruebas, cobertura, k6, seguridad y evidencias) está en [specs/003-gestion-productos/quickstart.md](specs/003-gestion-productos/quickstart.md). En corto, desde `backend/`:

```bash
npm ci
cp .env.example .env
npm run bd:local        # PostgreSQL local (otra terminal)
npm run migration:run
npm run admin:crear
npm run start:dev
npm run test:unit       # sin base de datos
```

## Calidad

Los atributos QA-01 a QA-06 del módulo Productos tienen escenarios, umbrales y herramientas definidos en [docs/calidad/atributos-de-calidad.md](docs/calidad/atributos-de-calidad.md). Los resultados reales y su estado (`PASS`, `FAIL` o `PENDIENTE`) están en [reports/quality/summary/resumen-calidad.md](reports/quality/summary/resumen-calidad.md); lo no ejecutado figura como `PENDIENTE`, nunca como aprobado.
