# Quickstart de validación: Gestión de productos

**Spec**: [spec.md](spec.md) · **Contrato**: [contracts/productos-api.md](contracts/productos-api.md) · **OpenAPI**: [docs/api/openapi.yaml](../../docs/api/openapi.yaml) · **Modelo**: [data-model.md](data-model.md) · **Calidad**: [docs/calidad/atributos-de-calidad.md](../../docs/calidad/atributos-de-calidad.md)

Guía reproducible para levantar el backend, ejecutar todas las pruebas y producir las evidencias de calidad. Todos los comandos son scripts reales de [backend/package.json](../../backend/package.json) o herramientas externas indicadas como tales; se ejecutan **desde `backend/`** salvo que se diga otra cosa. Convenciones de [001 · quickstart](../001-usuarios-autenticacion-roles/quickstart.md) y [002 · quickstart](../002-gestion-negocios/quickstart.md).

**Estado de las herramientas** (✅ ejecutada con evidencia real · ⏳ integrada, pendiente de ejecutar en este entorno): Jest unitarias/integración/concurrencia ✅ · Jest Coverage ✅ · ESLint y `complexity` ✅ · OpenAPI + Ajv ✅ · Postman/newman ✅ · jscpd ✅ · k6 ✅ (ejecutado con la imagen Docker `grafana/k6`) · OWASP ZAP ✅ (ejecutado con la imagen Docker `ghcr.io/zaproxy/zaproxy:stable`, 2026-11-18).

## 1. Instalación

Requisitos: Node.js ≥ 22 y npm. No hay frontend en esta funcionalidad (la aplicación web es **PLANIFICADA**); la API se prueba con Jest, Postman o k6.

```bash
cd backend
npm ci
```

## 2. Variables de entorno

```bash
cp .env.example .env     # en PowerShell: Copy-Item .env.example .env
```

Edite `.env` y revise, como mínimo: `BD_CONTRASENA`, `ADMIN_CORREO` y `ADMIN_CONTRASENA` (primer Administrador). `ENTORNO=local` desactiva la exigencia de HTTPS (RNF-12); fuera del entorno local la API rechaza HTTP. `BD_NOMBRE_PRUEBAS` (por defecto `marketplace_pruebas`) es la base que las pruebas limpian en cada caso.

## 3. Base de datos

Con PostgreSQL propio, configure `BD_*` en `.env`. Sin Docker ni instalación, el proyecto trae un PostgreSQL local de desarrollo ([ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md)):

```bash
npm run bd:local      # déjelo corriendo en su propia terminal; Ctrl+C lo detiene
```

Las bases deben estar en `UTF8` (el servidor local se inicializa así y las pruebas recrean la base de pruebas si no lo está).

## 4. Migraciones y primer Administrador

```bash
npm run migration:run   # crea, entre otras, la tabla productos (migración CrearProductos)
npm run admin:crear     # crea el primer Administrador con ADMIN_CORREO / ADMIN_CONTRASENA
```

## 5. Ejecución del backend

```bash
npm run start:dev                 # desarrollo (ts-node)
# o, compilado:
npm run build && npm start        # escucha en PUERTO (3000 por defecto)
```

Comprobación: `curl http://localhost:3000/salud` → `{"estado":"ok","baseDatos":"ok"}`.

## 6. Frontend

No existe. La aplicación web / PWA es **PLANIFICADA** ([diagrama de contenedores](../../arquitectura/diagramas/02-diagrama-contenedores.md)).

## 7–9. Pruebas unitarias, de integración (E2E de API) y de concurrencia

| Comando | Qué ejecuta | Necesita PostgreSQL |
|---------|-------------|---------------------|
| `npm run test:unit` | Dominio (`Producto`, `Precio`, categorías), política de acceso ampliada, los 5 casos de uso con puertos simulados y la prueba de diagramas frente al código | No |
| `npm run test:integration` | La API de Productos contra PostgreSQL con dos negocios reales; repositorio y restricciones de la base; conformidad del contrato OpenAPI; `GET /salud`. Es la «E2E» de la API | Sí |
| `npm run test:concurrency` | Actualizaciones simultáneas, activar/desactivar simultáneos y publicar frente a quitar el precio | Sí |

Resultado esperado: todas pasan, incluidas las de las funcionalidades 001 y 002 sin cambios (en la última ejecución registrada: 802 pruebas en 56 suites, ver [resumen de calidad](../../reports/quality/summary/resumen-calidad.md)).

## 10. Cobertura

```bash
npm run test:coverage -- --json --outputFile=../reports/quality/summary/jest-resultados.json
npm run calidad:cobertura      # resumen por módulo y capa → reports/quality/coverage/resumen-cobertura.md
```

Umbrales (QA-04): líneas del módulo Productos ≥ 85 %; dominio + aplicación ≥ 90 % de líneas y ≥ 80 % de ramas.

## 11. Lint, arquitectura y mantenibilidad

```bash
npm run lint                 # errores de lint + reglas de capas y de módulos (QA-03.1, QA-03.2)
npm run calidad:lint         # lo mismo, con informe → reports/quality/maintainability/eslint.json
npm run calidad:complejidad  # complejidad ciclomática > 10 → .../complejidad.json (QA-03.3)
npm run calidad:duplicacion  # jscpd (se descarga con npx la primera vez) → .../jscpd-report.json (QA-03.4)
```

## 12. OpenAPI y Postman

- **OpenAPI**: [docs/api/openapi.yaml](../../docs/api/openapi.yaml). Se valida contra la API real con `npm run calidad:interoperabilidad` (guarda `reports/quality/interoperability/resultado-jest.json`); la misma prueba corre dentro de `npm run test:integration`.
- **Postman**: importe [docs/api/postman/marketplace-productos.postman_collection.json](../../docs/api/postman/marketplace-productos.postman_collection.json) y el entorno [local.postman_environment.json](../../docs/api/postman/local.postman_environment.json) (ajuste `adminCorreo` y `adminContrasena`). Por línea de comandos (requiere `newman` instalado: `npm i -g newman`):

```bash
# con el backend en marcha (paso 5) y el primer Administrador creado (paso 4):
ADMIN_CORREO=admin@ejemplo.com ADMIN_CONTRASENA='su-contraseña' npm run calidad:postman
```

El script ejecuta `newman` y guarda en `reports/quality/interoperability/newman-resultados.json` una evidencia **saneada** (estadísticas y resultado por solicitud): el informe bruto de newman contiene contraseñas y cookies de sesión, por eso se escribe en un directorio temporal y se borra. Resultado registrado: 41 solicitudes, 84 aserciones, 0 fallos.

La colección recorre las 5 operaciones, los errores 400 y el aislamiento entre negocios (403 sobre producto ajeno, inexistente e identificador inválido) y el 401 sin sesión. Cada corrida crea usuarios, negocios y productos nuevos: úsela contra una base de desarrollo.

## 13. Rendimiento con k6

Prueba ligera y reproducible ([backend/tests/performance/productos.js](../../backend/tests/performance/productos.js)): 5 usuarios virtuales (cada uno un vendedor distinto), ~45 s, sobre los 5 endpoints reales de Productos. **No es destructiva** y crea sus propios datos.

1. Backend y PostgreSQL en marcha, migraciones aplicadas y primer Administrador creado (pasos 3 a 5). Use una base de desarrollo o de pruebas.
2. Instale k6 ([instalación](https://grafana.com/docs/k6/latest/set-up/install-k6/); por ejemplo `winget install k6`).
3. Ejecute (desde `backend/`):

```bash
k6 run \
  --summary-export=../reports/quality/performance/productos-resumen.json \
  -e ADMIN_CORREO=admin@ejemplo.com -e ADMIN_CONTRASENA='su-contraseña' \
  tests/performance/productos.js
```

Variables opcionales: `-e BASE_URL=http://localhost:3000 -e VUS=5 -e DURACION=30s -e VENDEDORES=5`. Con Docker (alternativa): `docker run --rm -i --add-host host.docker.internal:host-gateway -v "$PWD/tests/performance:/scripts" -v "$PWD/../reports/quality/performance:/salida" grafana/k6 run --summary-export=/salida/productos-resumen.json -e BASE_URL=http://host.docker.internal:3000 -e ADMIN_CORREO=… -e ADMIN_CONTRASENA=… /scripts/productos.js`.

El script mide requests, tiempo de respuesta (p50, p95, p99), tasa de error, throughput y usuarios virtuales, y trae sus umbrales (`options.thresholds`). Los resultados se guardan en `reports/quality/performance/productos-resumen.json`. **Estado actual: ✅ ejecutado el 2026-11-18 con la imagen Docker** (k6 v2.3.0; en Windows con Git Bash anteponga `MSYS_NO_PATHCONV=1` y use rutas de Windows en los volúmenes, por ejemplo `$(pwd -W)`): p50 14,21 ms, p95 168,57 ms, p99 464,36 ms, 17,23 req/s, 0 % de error; QA-01 y QA-06.2 en `PASS`.

## 14. Seguridad

- **Autorización (ejecutada)**: Jest + supertest cubren sin sesión, rol incorrecto (Cliente, Repartidor, Administrador), vendedor sin negocio, producto de otro negocio, inexistente, identificador inválido y modificación, publicación y cambio de estado no autorizados (`tests/integration/productos/*.e2e-spec.ts` y `eventos-seguridad.e2e-spec.ts`).
- **Análisis dinámico con OWASP ZAP (✅ ejecutado el 2026-11-18: 0 alertas de riesgo Alto)**: con la API en marcha y Docker activo, procedimiento (ajuste las rutas a su sistema):

```bash
cp ../docs/api/openapi.yaml ../reports/quality/security/openapi.yaml
docker run --rm --add-host host.docker.internal:host-gateway \
  -v "$PWD/../reports/quality/security:/zap/wrk:rw" -t ghcr.io/zaproxy/zaproxy:stable \
  zap-api-scan.py -t openapi.yaml -f openapi -O http://host.docker.internal:3000 \
  -J zap-reporte.json -r zap-reporte.html -I
rm ../reports/quality/security/openapi.yaml
```

Es un análisis **sin sesión** de la API (cabeceras, manejo de rutas protegidas, errores). El análisis autenticado queda fuera de alcance. Umbral: 0 alertas de riesgo Alto (QA-02.2).

## 15. Generación y consolidación de evidencias

```bash
npm run calidad:resumen     # lee reports/quality/** y escribe summary/resumen-calidad.md con PASS / FAIL / PENDIENTE
```

Estructura y significado de cada carpeta: [reports/quality/README.md](../../reports/quality/README.md). Un resultado sin evidencia queda `PENDIENTE`; nunca se escribe a mano.

## Escenarios de validación (un escenario por criterio de aceptación)

| # | Escenario | Resultado esperado | Cubre |
|---|-----------|--------------------|-------|
| 1 | Negocio/Vendedor con negocio registra un producto con nombre, descripción, categoría y precio válidos | `201`, `estado` `ACTIVO`, `publicado` `false`, `negocioId` el de su negocio | HU-09 CA-01 a CA-03, FR-001 a FR-007 |
| 2 | Registrar con solo el nombre | `201`, `precio`, `descripcion` y `categoria` en `null` | D-2, FR-003 |
| 3 | Registrar sin nombre, con nombre o descripción demasiado largos, con categoría fuera de la lista, con precio inválido (`"0"`, `"-1"`, `"1.234"`, `"abc"`, `"1000000"`) o con campos no declarados (`negocioId`, `estado`, `publicado`) | `400` indicando qué corregir; no se crea el producto | FR-003, FR-004, FR-005 |
| 4 | Registrar con un Cliente o sin sesión | `403` / `401` | FR-015, RF-05 |
| 5 | Registrar con un Negocio/Vendedor que no tiene negocio | `403`; evento con motivo `PERTENENCIA` | A-10 |
| 6 | Dos productos con el mismo nombre en el mismo negocio | Ambos se crean | A-3 |
| 7 | El responsable consulta su producto (desactivado y no publicado incluidos) | `200` con todos sus datos y estados | A-8, FR-013 |
| 8 | Actualizar nombre, descripción, categoría y precio con datos válidos | `200`; una consulta posterior muestra los valores nuevos | HU-10 CA-01, CA-02, FR-004, FR-008 |
| 9 | Actualización parcial: enviar solo un campo; enviar un campo opcional vacío o `null` | Los demás campos no cambian; el campo opcional queda sin dato; el nombre vacío es `400` | FR-008 |
| 10 | Actualizar con precio o categoría inválidos | `400`; el producto no cambia (la categoría anterior se conserva) | FR-004, FR-005 |
| 11 | Quitar la categoría con `categoria: null` | `200`; `categoria` `null` | FR-005 |
| 12 | Actualizar un producto desactivado y uno publicado | Se guarda; `estado` y `publicado` no cambian | FR-012 |
| 13 | Quitar el precio (`precio: null`) a un producto publicado | `400`; el producto sigue con precio y publicado | D-2, FR-004 |
| 14 | El responsable del negocio A intenta actualizar, activar/desactivar, publicar o consultar un producto del negocio B | `403`; B no cambia; evento `ACCESO_RECHAZADO` con motivo `PERTENENCIA` | HU-10 CA-03, FR-014, SC-002 |
| 15 | Las mismas operaciones sobre un identificador inexistente o con formato inválido | `403` (igual que el producto ajeno, nunca `404`) | A-9 |
| 16 | Un Cliente o un usuario sin sesión intentan actualizar, cambiar el estado o publicar | `403` con motivo `ROL` / `401` | FR-015, SC-003 |
| 17 | El responsable desactiva y reactiva su producto | `200` en cada paso; el estado se refleja en la consulta; la publicación no cambia | HU-11 CA-01, FR-009, FR-012 |
| 18 | Pedir el estado de actividad que el producto ya tiene | `200` sin cambios (`actualizadoEn` no cambia) | FR-009 |
| 19 | Valor de estado no válido | `400` | FR-009 |
| 20 | Publicar un producto con precio | `200`, `publicado` `true` | HU-12 CA-01, FR-010 |
| 21 | Publicar un producto sin precio | `400` indicando que falta el precio; sigue no publicado | D-2, FR-010 |
| 22 | Despublicar un producto publicado; despublicar uno no publicado; publicar uno ya publicado | `200` en todos; los repetidos sin cambios | D-1, FR-010 |
| 23 | Publicar un producto desactivado; activar/desactivar un producto publicado | Queda desactivado y publicado a la vez; la publicación no cambia al cambiar la actividad | D-1, FR-007, FR-012 |
| 24 | `publicado` ausente o no booleano | `400` | FR-010 |
| 25 | Un responsable cuyo negocio está desactivado gestiona sus productos | Todas las operaciones funcionan | A-6 |
| 26 | Un Administrador cambia el rol de un responsable y este intenta gestionar sus productos | `403`; los productos conservan datos, estados y asociación | FR-017 |
| 27 | Revisar los eventos de seguridad generados | Hay `ACCESO_RECHAZADO` con usuario (si existe), operación, motivo y fecha y hora para sin sesión, rol y pertenencia | FR-016 |
| 28 | Ninguna respuesta incluye `responsableId`, correo ni rol | Verificado en todas las operaciones | FR-018 |
| 29 | Dos actualizaciones simultáneas del mismo producto, con campos distintos y con el mismo campo | Ambas terminan sin error; con campos distintos se conservan los dos cambios; con el mismo campo prevalece el último guardado | Caso límite de la spec, research §7 |
| 30 | Solicitudes simultáneas de activar y desactivar el mismo producto | Terminan sin error; queda un estado válido coherente con las respuestas | Caso límite de la spec, research §3 |
| 31 | Publicar y quitar el precio a la vez sobre el mismo producto | Nunca queda un producto publicado sin precio | D-2, research §4 |

**Evidencia de los 31 escenarios** (ejecutada el 2026-11-05; 802/802 pruebas aprobadas en `reports/quality/summary/jest-resultados.json`): los escenarios 1 a 28 tienen pruebas de integración cuyo título lleva «escenario N» en `backend/tests/integration/productos/*.e2e-spec.ts` (el 11 junto al 9, en `actualizacion.e2e-spec.ts`); los escenarios 29, 30 y 31 están en `backend/tests/concurrency/` (`actualizacion-producto-concurrente`, `estado-producto-concurrente` y `publicar-frente-a-precio`). La colección Postman (84/84 aserciones) los complementa desde un cliente externo.

**Criterios de éxito** (spec §Success Criteria): SC-002 a SC-007 tienen evidencia automática (SC-002 y SC-003: escenarios 14 a 16 y 4; SC-004: escenarios 8, 17, 20 y 22; SC-005, que el 100 % de los productos quede identificable como publicado o no publicado: escenarios 1, 7, 20, 22 y 23; SC-006: escenarios 14, 17 y 23; SC-007: la suite completa).

**SC-001 sigue PENDIENTE**: «registrar un producto en menos de 2 minutos» mide el tiempo de una **persona** y no hay interfaz de usuario; se comprobará manualmente con el servicio en marcha siguiendo el escenario 1. No puede sustituirse por la latencia de la API (QA-01, k6), que mide otra cosa. Mientras no se mida, T051 y T075 permanecen abiertas.
