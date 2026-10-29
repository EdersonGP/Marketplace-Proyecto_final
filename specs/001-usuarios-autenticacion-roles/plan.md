# Implementation Plan: Usuarios, autenticación y control de acceso por roles

**Branch**: `001-usuarios-autenticacion-roles` | **Date**: 2026-10-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-usuarios-autenticacion-roles/spec.md`

**Trazabilidad**: RF-01 a RF-05, RF-96 · RNF-10 a RNF-13 · DA-03, DA-06 · ADR-001, ADR-002, ADR-006, ADR-009 · HU-01 a HU-04 · Módulo: Usuarios y autenticación

## Summary

Implementar el módulo **Usuarios y autenticación** del Monolito Modular: registro
(siempre con rol Cliente), inicio y cierre de sesión, perfil propio, y control de
acceso por rol y pertenencia del recurso, con sesión en servidor, vencimiento por
inactividad y bloqueo temporal por intentos fallidos. El módulo expone a los demás
módulos una política de acceso reutilizable y registra eventos de seguridad mediante un
puerto de auditoría. Los detalles técnicos (decididos con el usuario el 2026-10-29) son
TypeScript + NestJS, PostgreSQL, sesión en servidor con identificador opaco y argon2id;
quedan registrados en
[ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md) y
detallados en [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5.x sobre Node.js 22 LTS

**Primary Dependencies**: NestJS (módulos e inyección de dependencias), TypeORM (acceso a datos y migraciones), argon2 (hash de credenciales), class-validator (validación de forma en Presentación)

**Storage**: PostgreSQL (base de datos única compartida por los módulos del monolito, ADR-001)

**Testing**: Jest (unitarias de dominio y aplicación sin base de datos) y supertest (integración de la API contra PostgreSQL de pruebas)

**Target Platform**: Servidor Linux/Windows con Node.js; cliente web (el cliente concreto no forma parte de esta funcionalidad)

**Project Type**: web-service (backend del monolito modular; no incluye frontend)

**Performance Goals**: registro e inicio de sesión perciben respuesta inmediata (SC-001, SC-006); verificación de sesión por solicitud sin degradación notable con concurrencia normal (RNF-02)

**Constraints**: sesión vence tras 30 min de inactividad (renovable); bloqueo tras 5 intentos fallidos consecutivos por correo durante 15 min; contraseña de 8 a 128 caracteres; comunicaciones solo por canal cifrado (RNF-12); credenciales nunca en respuestas ni registros

**Scale/Scope**: alcance académico; un solo módulo, 4 roles, 6 operaciones HTTP (ver [contracts/usuarios-api.md](contracts/usuarios-api.md))

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación inicial | Evaluación tras el diseño |
|-----------|--------------------|---------------------------|
| I. Spec-driven | ✅ El plan cita HU-01 a HU-04 y RF-01 a RF-05; no implementa aspectos pendientes de §3.15 | ✅ Sin cambios |
| II. Trazabilidad | ✅ Identificadores citados; eventos de seguridad con usuario y fecha (FR-013) | ✅ Eventos definidos en [data-model.md](data-model.md) |
| III. Monolito modular | ✅ Módulo `usuarios`; solo depende del contrato público del módulo `auditoria` | ✅ Ningún módulo accede a tablas de otro; reglas de lint limitan las importaciones entre módulos a su `index.ts` (T005) |
| IV. Clean Architecture | ✅ Cuatro capas en el módulo; dominio sin NestJS, TypeORM ni argon2 | ✅ Puertos: repositorios, hasheo, sesiones, reloj, auditoría |
| V. Inventario | ✅ No aplica (sin inventario en esta funcionalidad) | ✅ No aplica |
| VI. Seguridad | ✅ Rol y pertenencia verificados en casos de uso; credenciales protegidas | ✅ Política de acceso en dominio, consultada por todos los casos de uso no públicos (cerrar sesión, perfil, cambio de rol); guardias solo como primera barrera; rechazos registrados como eventos |
| VII. Flujo compra/entrega | ✅ No aplica | ✅ No aplica |
| VIII. Pruebas | ✅ Cada CA de HU-01 a HU-04 mapeado a pruebas, incluidos casos negativos | ✅ Ver [quickstart.md](quickstart.md) |
| IX. Incremental | ✅ Fuera de alcance: recuperación de contraseña, verificación de correo, terceros, administración de usuarios | ✅ Se añade solo el caso de uso de cambio de rol exigido por FR-014/FR-014b |
| X. Documentación | ✅ ADR-009 registra el stack y el mecanismo de sesión; ADR-006 recibe las reglas complementarias; SDD referencia ADR-009; RF-04, RF-93, RF-96, HU-01, HU-02, HU-04 y HU-57 ya actualizados (T059 y T060 solo verifican) | ✅ Sin cambios |

**Resultado**: sin violaciones; no se requiere Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-usuarios-autenticacion-roles/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   └── usuarios-api.md  # Fase 1
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit-tasks; no lo crea este comando)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   └── modules/
│       ├── usuarios/
│       │   ├── index.ts             # API pública (Actor, Rol, PoliticaAcceso, guardias)
│       │   ├── dominio/             # Usuario, Rol, Sesion, PoliticaAcceso, tipos de evento de seguridad
│       │   ├── aplicacion/          # Casos de uso y puertos (interfaces)
│       │   ├── infraestructura/     # Repositorios TypeORM, hash argon2, sesiones, reloj
│       │   └── presentacion/        # auth.controller, usuarios.controller (cambio de rol), perfil.controller, DTO, guardias
│       └── auditoria/
│           ├── index.ts             # API pública: puerto RegistroEventosSeguridad
│           ├── aplicacion/          # Puerto RegistroEventosSeguridad y EventoSeguridad (contrato genérico)
│           └── infraestructura/     # Adaptador y tabla de eventos de seguridad
├── migrations/
├── scripts/
│   └── crear-primer-administrador.ts
└── tests/
    ├── unit/                        # Dominio y aplicación sin base de datos
    ├── integration/                 # API + PostgreSQL
    └── concurrency/                 # Doble registro simultáneo con el mismo correo
```

**Structure Decision**: aplicación backend única (`backend/`) con un directorio por
módulo bajo `src/modules/`, y cuatro capas dentro de cada módulo (ADR-001, ADR-002). El
módulo `auditoria` se crea solo con lo mínimo para recibir eventos de seguridad (RF-97
a RF-99 como criterio general); sus consultas (RF-101) quedan fuera de alcance. El puerto
`RegistroEventosSeguridad` pertenece a `auditoria` (que no depende de `usuarios`);
`usuarios` lo consume mediante `auditoria/index.ts` y define sus propios tipos de evento.

## Complexity Tracking

Sin violaciones de la constitución; no aplica.
