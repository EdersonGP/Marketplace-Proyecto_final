# ADR-009: Stack tecnológico del backend, persistencia y mecanismo de sesión

## Estado

Aceptada

## Contexto

Los ADR-001 a ADR-008 definen el estilo (Monolito Modular), el enfoque
interno (Clean Architecture) y decisiones conceptuales para inventario,
pagos, caché, autenticación, pedidos y delivery. Todos ellos declaran de
forma explícita que no dependen de una tecnología específica y dejan abierta
la elección de lenguaje, framework, base de datos y mecanismos técnicos.

Para iniciar la implementación, empezando por el módulo de Usuarios y
autenticación (especificación `specs/001-usuarios-autenticacion-roles/`), es
necesario fijar esas elecciones. La constitución del proyecto (Principios IX y
X) exige que las decisiones tecnológicas que los ADR dejan abiertas se tomen y
documenten al implementar, sin alterar las decisiones conceptuales aceptadas.

---

## Problema

Se necesita decidir:

1. El lenguaje y el framework del backend del monolito modular.
2. La base de datos y el acceso a datos de la persistencia centralizada.
3. El mecanismo técnico de sesión autenticada que implementa ADR-006.
4. El algoritmo de protección de credenciales.

Las opciones elegidas deben permitir la organización modular (ADR-001), la
separación en capas con inversión de dependencias (ADR-002), el control de
transacciones y concurrencia exigido por ADR-003 y el cierre inmediato de
sesión y aplicación de cambios de rol que exige la especificación de
usuarios.

---

## Decisión

Se adoptan las siguientes elecciones técnicas para el backend:

| Aspecto | Decisión |
| --- | --- |
| Lenguaje y plataforma | TypeScript 5.x sobre Node.js 22 LTS |
| Framework | NestJS |
| Base de datos | PostgreSQL, base única compartida por los módulos del monolito |
| Acceso a datos y migraciones | TypeORM con migraciones versionadas |
| Sesión autenticada | Sesión en servidor con identificador opaco, enviado en una cookie `HttpOnly`, `Secure` y `SameSite=Lax`; el estado se almacena en la base de datos |
| Protección de credenciales | Hash con argon2id y sal por usuario |
| Pruebas | Jest (unitarias, de integración y de concurrencia; cobertura con Jest Coverage) y supertest (integración de la API) |

Reglas que acompañan la decisión:

- El **dominio** no importa NestJS, TypeORM ni argon2. Estas tecnologías solo
  aparecen en Presentación, Infraestructura y en el cableado de módulos
  (ADR-002).
- Cada módulo se corresponde con un módulo de NestJS, y los demás módulos solo
  acceden a él mediante su API pública (ADR-001).
- El mecanismo de sesión implementa ADR-006 sin modificarlo: el rol se lee del
  usuario en cada solicitud y no se copia a la sesión.
- **Herramientas de desarrollo**: para ejecutar las pruebas de integración y
  de concurrencia sin depender de Docker ni de una instalación de PostgreSQL,
  el proyecto incluye `npm run bd:local` (paquete de desarrollo
  `embedded-postgres`), que levanta un PostgreSQL local. Es solo una
  comodidad de desarrollo: no forma parte del despliegue y puede sustituirse
  por cualquier servidor PostgreSQL configurado en `.env`. Las bases de datos del proyecto deben estar en codificación UTF-8; el servidor local se inicializa así y las pruebas recrean la base de pruebas si está en otra codificación.
- **Protocolo seguro**: fuera del entorno local la aplicación rechaza las
  solicitudes que no lleguen por HTTPS. Solo se confía en la cabecera
  `X-Forwarded-Proto` de un proxy inverso cuando se declara explícitamente
  (`CONFIANZA_PROXY=true`); por defecto no se confía en ella.
- **Intentos de acceso**: el conteo de fallos de inicio de sesión se actualiza
  de forma atómica por correo (bloqueo de fila en PostgreSQL), de modo que las
  solicitudes simultáneas no evaden el límite.
- **Medición de calidad**: las herramientas de medición y validación (k6, ESLint con `complexity`, jscpd, OpenAPI, Postman, OWASP ZAP) son herramientas de desarrollo y verificación, no forman parte de la arquitectura en ejecución ni del despliegue; se documentan en `docs/calidad/herramientas-y-medicion.md` y no alteran esta decisión.
- La elección **no** fija todavía: el mecanismo de caché (ADR-005), el
  proveedor de pagos (ADR-004), el servicio de notificaciones, ni la
  tecnología del cliente web. Cada uno requerirá su propia decisión.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-06 — Mantenibilidad**
- **DA-03 — Seguridad**

También contribuye a:

- DA-05 — Consistencia del inventario, por las transacciones y bloqueos de
  fila de PostgreSQL que requiere ADR-003.
- DA-07 — Trazabilidad, al permitir registrar eventos y relacionar operaciones
  en una misma base.
- DA-01 — Escalabilidad, al mantener la posibilidad de escalar la aplicación y
  la base de datos de forma progresiva.

---

## Justificación

- **NestJS** organiza la aplicación en módulos y proporciona inyección de
  dependencias, lo que se corresponde con el Monolito Modular y facilita
  definir puertos en la capa de Aplicación e implementarlos en
  Infraestructura.
- **PostgreSQL** ofrece transacciones y bloqueos de fila sólidos, necesarios
  para evitar la sobreventa (ADR-003) y para garantizar invariantes como la
  existencia de al menos un Administrador.
- La **sesión en servidor** hace inmediatos el cierre de sesión, el
  vencimiento por inactividad y la aplicación de un cambio de rol, porque el
  servidor es la fuente de verdad.
- **argon2id** es un algoritmo recomendado para almacenar credenciales; su uso
  detrás de un puerto aísla la biblioteca (ADR-002, ADR-006).

---

## Alternativas consideradas

- **Backend**: Java + Spring Boot, C# + ASP.NET Core, Python + FastAPI.
- **Base de datos**: MySQL/MariaDB, SQL Server.
- **Sesión**: token firmado autocontenido (JWT), descartado porque cerrar sesión
  y aplicar cambios de rol de forma inmediata exigiría mecanismos de revocación
  adicionales.
- **Credenciales**: bcrypt, válido pero más limitado.

---

## Consecuencias

### Consecuencias positivas

- Correspondencia directa entre módulos del monolito y módulos del framework.
- Pruebas de dominio y aplicación sin infraestructura.
- Control transaccional y de concurrencia adecuado para ADR-003.
- Cierre de sesión y cambios de rol efectivos de inmediato.

### Consecuencias negativas

- Dependencia de un framework y de un ecosistema concretos.
- Cada solicitud autenticada consulta el estado de la sesión en la base de
  datos.
- Requiere disciplina para que el framework no penetre en el dominio.
- Sustituir una de estas tecnologías exige reimplementar su adaptador de
  Infraestructura.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** los módulos se implementan como módulos del
  framework dentro de una única aplicación.
- **ADR-002 — Clean Architecture:** las tecnologías elegidas se confinan a las
  capas externas.
- **ADR-003 — Consistencia del inventario:** PostgreSQL proporciona el
  mecanismo de persistencia sobre el que se aplicarán las transacciones y el
  control de concurrencia.
- **ADR-004, ADR-005, ADR-008:** no se ven afectados; sus elecciones técnicas
  siguen abiertas.
- **ADR-006 — Autenticación y autorización:** permanece como decisión
  conceptual; este ADR concreta su mecanismo técnico de sesión y de
  almacenamiento de credenciales.

---

## Trazabilidad

```text
DA-06 / DA-03
  ↓
ADR-009
  ↓
Backend (TypeScript + NestJS) · PostgreSQL · Sesión en servidor · argon2id
  ↓
Módulo Usuarios y autenticación (specs/001-usuarios-autenticacion-roles)
  ↓
Adaptadores de Infraestructura de todos los módulos
```
