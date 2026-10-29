# Research: Usuarios, autenticación y control de acceso por roles

**Date**: 2026-10-29 · **Plan**: [plan.md](plan.md)

Las decisiones de stack y sesión (§1 a §3 y §6) quedan registradas en
[ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md).

Las decisiones marcadas como "decidido con el usuario" se confirmaron el 2026-10-29. El
resto son valores por defecto razonables que el plan fija porque la especificación los
delegó (FR-003b, FR-003c, FR-015 y los supuestos de perfil y contraseña). Todas se
pueden cambiar sin alterar las decisiones conceptuales de ADR-006.

## 1. Lenguaje y framework

- **Decisión**: TypeScript sobre Node.js 22 LTS con NestJS (decidido con el usuario).
- **Justificación**: los módulos de NestJS se corresponden con los módulos del monolito
  (ADR-001) y su inyección de dependencias facilita definir puertos en Aplicación e
  implementarlos en Infraestructura (ADR-002).
- **Alternativas**: Java + Spring Boot, C# + ASP.NET Core, Python + FastAPI.
- **Salvaguarda**: el dominio no importa NestJS; el framework solo aparece en
  Presentación, Infraestructura y el cableado de módulos.

## 2. Persistencia

- **Decisión**: PostgreSQL, base única del monolito (decidido con el usuario), con
  TypeORM y migraciones versionadas.
- **Justificación**: la misma base servirá a ADR-003 (transacciones y bloqueos de fila)
  en funcionalidades posteriores. Aquí se apoya en la restricción de unicidad del correo
  para el registro concurrente.
- **Alternativas**: MySQL/MariaDB, SQL Server.

## 3. Mecanismo de sesión

- **Decisión**: sesión en servidor con identificador opaco, enviado en una cookie
  `HttpOnly`, `Secure` y `SameSite=Lax`; el estado se guarda en PostgreSQL (decidido con
  el usuario).
- **Justificación**: el cierre de sesión (FR-003, SC-005), el vencimiento por
  inactividad (FR-003b) y la aplicación inmediata de un cambio de rol son directos
  porque el servidor es la fuente de verdad. El rol se lee en cada solicitud desde el
  usuario, no se copia a la sesión.
- **Alternativas**: JWT autocontenido (exige revocación para cerrar sesión y cambios de
  rol inmediatos).

## 4. Vencimiento por inactividad

- **Decisión**: 30 minutos desde la última solicitud autenticada; cada solicitud válida
  renueva la marca de actividad.
- **Justificación**: equilibrio habitual entre seguridad (DA-03) y comodidad. Se
  configura en un único lugar.

## 5. Bloqueo por intentos fallidos

- **Decisión**: 5 intentos fallidos consecutivos por correo normalizado bloquean nuevos
  intentos durante 15 minutos; el contador se reinicia con un acceso correcto. Los
  intentos se cuentan por correo aunque no exista, y la respuesta es siempre la misma
  (401 genérico) para que no revele si el correo está registrado (FR-003c).
- **Justificación**: frena adivinación de contraseñas sin necesitar desbloqueo manual.
- **Alternativas**: bloqueo por IP (afecta redes compartidas); bloqueo hasta intervención
  del Administrador (descartado en la clarificación).

## 6. Almacenamiento de credenciales

- **Decisión**: hash con argon2id con sal por usuario; las contraseñas tienen entre 8 y
  128 caracteres. La comparación se hace en la capa de Infraestructura a través de un
  puerto `HashCredenciales`.
- **Justificación**: algoritmo recomendado para almacenar contraseñas; el puerto aísla la
  biblioteca (ADR-006, ADR-002).
- **Alternativas**: bcrypt (válido, más limitado en longitud efectiva).

## 7. Datos básicos de registro y perfil

- **Decisión**: registro con correo, contraseña y nombre completo; perfil con nombre
  completo y teléfono opcional. El correo se normaliza (minúsculas, sin espacios) y no
  forma parte del perfil editable porque es el identificador de acceso.
- **Justificación**: mínimo necesario para identificar al usuario (supuesto de la
  especificación). El cambio de correo no está en RF-01 a RF-05.

## 8. Primer Administrador (FR-015)

- **Decisión**: un script de línea de comandos (`scripts/crear-primer-administrador.ts`)
  que recibe correo y contraseña por variables de entorno, crea el usuario con rol
  Administrador y se rechaza a sí mismo si ya existe algún Administrador.
- **Justificación**: no depende del registro público (FR-014) y se puede ejecutar una
  sola vez de forma controlada. El script usa los mismos casos de uso y puertos, no
  inserta filas directamente.
- **Alternativas**: usuario sembrado fijo en una migración (credencial conocida en el
  repositorio, descartada por seguridad).

## 9. Control de acceso reutilizable

- **Decisión**: la regla vive en el Dominio como `PoliticaAcceso`
  (`permitir(actor, operación, recurso)`); cada caso de uso de cualquier módulo recibe
  un `Actor` (id y rol) y la consulta. Una guardia de NestJS exige sesión válida y rechaza
  por rol como primera barrera, pero no reemplaza la verificación del caso de uso
  (ADR-006: se aplica sin importar cómo se invoque).
- **Justificación**: los demás módulos reutilizan la política sin depender de NestJS.

## 10. Cambio de rol dentro de este módulo

- **Decisión**: esta funcionalidad incluye el caso de uso `CambiarRolUsuario` y su
  endpoint, restringidos al Administrador y con las reglas de FR-014b. La gestión
  completa de usuarios por el Administrador (listar, consultar; RF-92) sigue fuera de
  alcance.
- **Justificación**: sin el caso de uso no pueden probarse FR-014, FR-014b ni FR-011.

## 11. Registro de eventos de seguridad

- **Decisión**: el puerto `RegistroEventosSeguridad` y el contrato genérico
  `EventoSeguridad` pertenecen al módulo `auditoria` (`auditoria/aplicacion`, expuestos
  por `auditoria/index.ts`); `auditoria` no depende de `usuarios`. El módulo Usuarios lo
  consume y define sus propios tipos de evento. El adaptador de `auditoria` guarda una
  tabla de eventos (tipo, usuario responsable cuando existe, fecha y hora, detalle sin
  credenciales). Un fallo al registrar un evento no se silencia: se informa en el
  registro técnico y no cambia el resultado de la operación de acceso.
- **Rechazos**: los casos de uso y las guardias emiten `ACCESO_RECHAZADO` (con el motivo:
  sin sesión, rol o pertenencia) cuando rechazan una solicitud (FR-013).
- **Justificación**: cumple FR-013 sin implementar todavía todo el módulo Auditoría.

## 12. Protección de comunicaciones (RNF-12)

- **Decisión**: la aplicación exige HTTPS en entornos no locales (cookie `Secure`,
  cabeceras de seguridad); en desarrollo local se permite HTTP.
- **Justificación**: el cifrado en tránsito se termina normalmente en la infraestructura
  de despliegue, que queda fuera de esta funcionalidad.

## 13. Inicio de sesión con una sesión ya activa

- **Decisión**: cada inicio de sesión crea una sesión nueva e independiente (por ejemplo,
  desde otro dispositivo); cerrar una sesión no cierra las demás.
- **Justificación**: es el comportamiento más simple y no exige reglas de sesión única que
  la documentación no pide.

## 14. Rol enviado en el registro

- **Decisión**: un registro que incluye un campo de rol se rechaza con `400` (datos
  inválidos); nunca se aplica ni se ignora en silencio.
- **Justificación**: refuerza FR-014 y deja un único resultado verificable.

## 15. Aislamiento entre negocios en esta funcionalidad

- **Decisión**: la regla se verifica en `PoliticaAcceso` con actores de prueba asociados a
  distintos negocios; el aislamiento con datos reales se verifica en el módulo Negocios.
- **Justificación**: esta funcionalidad no incluye recursos de negocio.

## Aclaraciones resueltas

No quedaron marcadores NEEDS CLARIFICATION en el contexto técnico.
