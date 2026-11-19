# Research: Gestión de productos

**Date**: 2026-11-04 · **Plan**: [plan.md](plan.md)

No se evaluó ninguna tecnología nueva: se conservan las decisiones de
[ADR-009](../../arquitectura/decisiones/ADR-009-stack-tecnologico-y-sesion.md). Este documento fija
las decisiones de diseño que la especificación delegó al plan. Las decisiones de alcance se
tomaron con el usuario el 2026-11-03 (D-1 a D-3 en *Clarifications* de la spec); el resto son
valores por defecto razonables que se pueden cambiar sin alterar ADR-006. La única decisión de
contenido que no respalda la documentación es la lista de categorías (§5), y está marcada para
revisión.

## 1. A quién pertenece el producto y cómo se conoce el negocio del actor

- **Decisión**: la tabla `productos` guarda el identificador del negocio (`negocio_id`). El
  negocio nunca llega como dato de entrada: se obtiene del usuario de la sesión. Para ello el
  módulo Negocios exporta por su `index.ts` un caso de uso de solo lectura,
  `ObtenerNegocioDelResponsable.ejecutar(usuarioId): Promise<string | null>`, que devuelve el
  identificador del negocio del responsable (o `null`). Productos lo consume mediante un puerto
  propio (`NegocioDelActor`) con un adaptador en Infraestructura.
- **Justificación**: la funcionalidad 002 (research §2) dejó diferido este contrato «hasta que
  Productos lo necesite» (Principio IX); es la forma mínima de que Productos conozca el negocio
  sin leer la tabla de otro módulo (Principio III) ni acoplar Usuarios con Negocios. El puerto
  mantiene los casos de uso libres de NestJS (Principio IV). El dato se lee en cada solicitud,
  igual que el rol.
- **Alternativas**: leer la tabla `negocios` desde Productos (viola el Principio III); copiar el
  negocio a la sesión (obliga a revalidarla); recibir `negocioId` en el cuerpo (permitiría
  registrar productos en negocios ajenos, FR-002).
- **Estado del negocio**: no se consulta. Un negocio desactivado puede seguir gestionando sus
  productos (A-6); por eso el contrato devuelve solo el identificador.

## 2. Ampliación de la política de acceso

- **Decisión**: se añaden a `Operacion` (módulo Usuarios) `REGISTRAR_PRODUCTO`,
  `ACTUALIZAR_PRODUCTO` (información, categoría y precio), `CAMBIAR_ESTADO_PRODUCTO`
  (activar/desactivar), `CAMBIAR_PUBLICACION_PRODUCTO` (publicar/despublicar) y
  `CONSULTAR_PRODUCTO` (consulta de gestión del propio producto), con estas reglas:

  | Operación | Condición |
  |-----------|-----------|
  | `REGISTRAR_PRODUCTO` | Rol `NEGOCIO_VENDEDOR` (si no, `ROL`) y actor con negocio propio (`actor.negocioId` definido; si no, `PERTENENCIA`, A-10) |
  | `ACTUALIZAR_PRODUCTO`, `CAMBIAR_ESTADO_PRODUCTO`, `CAMBIAR_PUBLICACION_PRODUCTO`, `CONSULTAR_PRODUCTO` | Rol `NEGOCIO_VENDEDOR` (si no, `ROL`) y `recurso.negocioId` igual al `negocioId` del actor (si no, `PERTENENCIA`) |

  Sin actor, todas rechazan con `SIN_SESION`. La regla genérica de pertenencia por negocio que ya
  existe se mantiene y se aplica a todas (ninguna es pública).
- **Producto inexistente**: el caso de uso busca el producto y pasa `recurso.negocioId` con el
  negocio del producto; si no existe lo deja indefinido, y la política rechaza con
  `PERTENENCIA` igual que si fuera ajeno (A-9, mismo mecanismo que la funcionalidad 002).
- **Justificación**: ADR-006 pide una política reutilizable que consulte todo caso de uso no
  público; la spec (FR-014) lo exige. Los cambios son aditivos y no alteran las operaciones de 001
  ni de 002, cuyas pruebas siguen aplicando.
- **Alternativas**: política propia en Productos (duplica la regla de pertenencia); una sola
  operación `GESTIONAR_PRODUCTO` (pierde el nombre de la operación en el evento de seguridad,
  FR-016, que debe indicar qué se intentó).

## 3. Estados independientes: actividad y publicación

- **Decisión**: dos atributos separados. `estado` con valores `ACTIVO` y `DESACTIVADO` (mismo
  vocabulario que el negocio) y `publicado` booleano. Un producto nace `ACTIVO` y no publicado
  (A-5). Cada cambio se hace con una operación que **fija** el valor deseado (idempotente), no con
  «alternar»: `PUT /productos/{id}/estado` y `PUT /productos/{id}/publicacion`.
- **Justificación**: D-1 pide independencia y despublicar; fijar el valor hace que repetir la
  solicitud no falle ni cambie nada (FR-009, FR-010). Es el patrón de 002 (research §6).
- **Concurrencia**: como se corrigió en 002 (T047), el cambio se persiste con una sentencia
  condicionada al valor actual en la base (`WHERE ... <> valor`), no comparando contra una lectura
  previa, y la fecha de actualización solo cambia si el valor realmente cambia. La respuesta se
  construye releyendo el producto.
- **Alternativas**: un único estado con cuatro valores (mezcla las dos reglas); alternar (no
  idempotente).

## 4. Precio y su invariante con la publicación

- **Decisión**: el precio es opcional (nulo mientras no se establezca). Tiene valor mayor que
  cero, hasta 2 decimales y máximo 999 999,99 (A-4). Se guarda como `numeric(8,2)`. En la API se
  recibe y devuelve como **cadena decimal** (`"12.50"`), no como número JSON; en el dominio es un
  valor `Precio` que trabaja en centavos enteros. La invariante «publicado exige precio» (D-2) se
  protege en el dominio (mensaje claro) y también con una restricción de la base:
  `CHECK (publicado = false OR precio IS NOT NULL)`. Una violación de esa restricción (carrera)
  se traduce a `DatosInvalidos` con el campo `precio`.
- **Justificación**: la cadena evita errores de coma flotante al validar «hasta 2 decimales»; el
  `CHECK` hace imposible que dos solicitudes simultáneas (publicar y quitar el precio) dejen un
  producto publicado sin precio, algo que la comprobación en la aplicación no garantiza.
- **Moneda**: no se modela (A-4): una moneda única de la plataforma.
- **Alternativas**: número JSON (ambigüedad de decimales); enteros en centavos en la API (obliga
  al cliente a convertir); solo validar en la aplicación (carrera).

## 5. Lista de categorías predefinida (D-3, A-12)

- **Decisión**: la lista es una constante del dominio, la misma para todos los negocios, con
  códigos estables en mayúsculas: `ALIMENTOS`, `BEBIDAS`, `ROPA_Y_CALZADO`, `ELECTRONICA`, `HOGAR`,
  `SALUD_Y_BELLEZA`, `LIBROS_Y_PAPELERIA`, `JUGUETES`, `MASCOTAS`, `OTROS`. La categoría del
  producto se guarda como ese código (columna de texto) y es opcional.
- **Aceptada por el usuario el 2026-11-04** como lista inicial, sin tabla ni endpoint de
  categorías.
- **No respaldada por la documentación**: los requisitos solo dicen «categorías» (RF-15, RF-20) y
  no enumeran ninguna. La lista es un **valor inicial razonable para un marketplace multivendedor
  de comercio local con recojo y delivery**, declarado para que el usuario lo revise; cambiarla es
  editar una constante y no altera ninguna regla de la spec.
- **Sin restricción en la base**: la columna no lleva `CHECK` con la lista, porque A-12 prevé que
  la lista cambie y que los productos existentes conserven su categoría; la validación vive en el
  dominio. Un producto cuya categoría ya no esté en la lista sigue siendo legible, y solo se
  rechaza si se intenta *enviar* ese valor.
- **Sin endpoint de listado**: ningún RF de esta funcionalidad lo pide (Principio IX); la lista se
  documenta en el contrato. Cuando la funcionalidad de búsqueda (RF-20) necesite filtrar, expondrá
  la lista.
- **Alternativas**: tabla `categorias` (implica gestión de categorías, descartada en D-3);
  validar contra una lista en configuración (complejidad sin requisito).

## 6. Formato de los datos del producto

- **Decisión**: nombre 1 a 120 caracteres (obligatorio, sin espacios sobrantes); descripción hasta
  1000; texto opcional vacío o en blanco equivale a «sin dato». Nombre no único (A-3). Un
  identificador con formato inválido se trata como inexistente.
- **Justificación**: mismas reglas de formato que Negocios (research §5 de 002) por coherencia;
  RF-16 no enumera más campos (A-2).
- **Alternativas**: campos adicionales (marca, unidad, imágenes): sin requisito.

## 7. Actualización parcial y concurrencia de ediciones

- **Decisión**: `PATCH` modifica solo los campos enviados y persiste solo esas columnas; dos
  ediciones simultáneas de campos distintos no se pisan, sobre el mismo campo prevalece la última
  guardada. La respuesta se construye releyendo el producto. Información (nombre, descripción,
  categoría) y precio van en la misma operación `ACTUALIZAR_PRODUCTO` (RF-12, RF-14).
  Actualizar nunca toca la actividad ni la publicación, y cambiarlas nunca toca la información
  (FR-012), porque cada operación persiste solo sus columnas.
- **Justificación**: la spec solo exige que el producto no quede corrupto; no se introduce control
  de versiones porque ningún RF lo pide (Principio IX).
- **Quitar el precio**: `precio: null` lo quita si el producto no está publicado; si lo está,
  `DatosInvalidos` (escenario 10 de US2). Publicar sin precio también es `DatosInvalidos`.

## 8. Rutas y respuesta de errores

- **Decisión**: rutas por identificador de producto (`/productos/{id}`); el registro es
  `POST /productos` y el negocio sale de la sesión. La política decide antes de revelar nada: un
  producto ajeno o inexistente (o con identificador de formato inválido) recibe `403`, nunca
  `404` (A-9). Los datos inválidos reciben `400` con los campos a corregir; sin sesión `401`.
- **Justificación**: coherente con 002 (research §8) y con SC-002: todo intento sobre un producto
  que no es del actor se rechaza sin revelar su existencia.
- **Alternativas**: `404` para inexistente (filtra existencia); rutas anidadas bajo
  `/negocios/{id}/productos` (el negocio ya está determinado por la sesión y añadiría un segundo
  identificador que verificar).

## 9. Respuesta de gestión

- **Decisión**: la representación del producto incluye `id`, `negocioId`, `nombre`,
  `descripcion`, `categoria`, `precio`, `estado` y `publicado`. `negocioId` es el identificador
  público del negocio; **nunca** se incluye el identificador del usuario responsable ni datos de
  su cuenta (FR-018).
- **Justificación**: el responsable y otros módulos necesitan saber a qué negocio pertenece; el
  identificador del usuario es interno (misma regla que 002, FR-011).

## 10. Eventos de seguridad

- **Decisión**: se reutiliza el puerto `RegistroEventosSeguridad` con el tipo `ACCESO_RECHAZADO`,
  la operación y el motivo (`SIN_SESION`, `ROL`, `PERTENENCIA`), igual que en 002.
- **Justificación**: FR-016 pide solo los rechazos; las altas y cambios de productos no son
  operaciones sobre pedidos, pagos, inventario o entregas (RF-97) y no se auditan, para no
  ampliar el alcance.

## 11. Persistencia sin clave foránea entre módulos

- **Decisión**: `productos.negocio_id` es un `uuid` sin clave foránea hacia `negocios`, con un
  índice por `negocio_id` (lo usará la consulta del catálogo).
- **Justificación**: Principio III; el valor proviene del negocio del actor, resuelto por el
  contrato de Negocios. La baja de negocios está fuera de alcance.
- **Alternativas**: clave foránea (acopla los esquemas de dos módulos).

## 12. Caché

- **Decisión**: ninguna en esta funcionalidad.
- **Justificación**: ADR-005 limita la caché a información de consulta frecuente y baja
  volatilidad; la gestión escribe y relee siempre de la fuente principal. El catálogo (consulta)
  decidirá cómo invalidar cuando cambien el precio, la actividad o la publicación.

## 13. Herramientas de medición y validación (QA-01 a QA-06)

La funcionalidad no solo debe funcionar: sus atributos de calidad deben poder **medirse** y **defenderse**. Esta decisión no es arquitectónica (no cambia estilo, módulos ni dependencias en tiempo de ejecución), por lo que **no genera un ADR**; se documenta aquí y en [docs/calidad/herramientas-y-medicion.md](../../docs/calidad/herramientas-y-medicion.md).

| Tema | Problema | Alternativas | Decisión | Atributo favorecido | Trade-off |
|------|----------|--------------|----------|---------------------|-----------|
| Rendimiento | Obtener p50/p95/p99, throughput y errores de los 5 endpoints | JMeter, Artillery, k6, scripts propios | **k6** (script JavaScript versionado) | QA-01 | Es un binario externo que hay que instalar; la carga es ligera y no dimensiona producción |
| Cobertura | Cuantificar la testabilidad | Istanbul/nyc, c8, Jest Coverage | **Jest Coverage** (ya presente) | QA-04 | Mide líneas/ramas, no calidad de las aserciones |
| Mantenibilidad | Verificar capas/módulos, complejidad y duplicación | SonarQube/SonarCloud; ESLint + `complexity` + jscpd | **ESLint + `complexity` + jscpd** | QA-03 | Sin panel histórico ni deuda técnica estimada; SonarCloud exige cuenta, token y subir el código a un tercero |
| Interoperabilidad | Que el contrato documentado sea el real | Solo documentación; OpenAPI generado desde el código; OpenAPI escrito + prueba de conformidad | **OpenAPI escrito + prueba de conformidad** (Jest + Ajv + yaml) | QA-05 | Dos dependencias de desarrollo y mantener el contrato a mano (la prueba falla si se desalinea) |
| Seguridad dinámica | Detectar vulnerabilidades visibles desde fuera | Pruebas manuales; OWASP ZAP | **OWASP ZAP** (análisis básico) | QA-02 | Herramienta pesada (Java/Docker); no sustituye las pruebas de autorización de Jest |
| Disponibilidad | Medir algo real sin infraestructura de alta disponibilidad | Kubernetes/balanceador; comprobación de salud + tasa de éxito | **`GET /salud` + tasa de éxito de k6** | QA-06 | Solo disponibilidad básica; no evalúa recuperación ni copias de seguridad (RNF-09) |
| Consolidación | Evitar resultados escritos a mano | Tabla manual; script que lee las evidencias | **`npm run calidad:resumen`** | todos | Un script más que mantener alineado con los umbrales |

## 14. Umbrales de los atributos

- **Decisión**: los umbrales de [docs/calidad/atributos-de-calidad.md](../../docs/calidad/atributos-de-calidad.md) son criterios de aceptación **propuestos** para un proyecto académico en una máquina local (por ejemplo, p95 < 500 ms con 5 usuarios virtuales, cobertura de dominio y aplicación ≥ 90 %), no valores derivados de los RNF: `requisitos/04` describe RNF-01 a RNF-03 en términos cualitativos («tiempos adecuados»).
- **Justificación**: sin un número, un atributo no es medible ni refutable. Se fija el umbral **antes** de medir y se registra el resultado aparte, de modo que un `FAIL` sea posible y por tanto un `PASS` signifique algo.
- **Alternativas**: dejar los RNF cualitativos (no verificable); copiar umbrales de otros sistemas (sin respaldo en este contexto).
- **Trade-off**: los umbrales pueden parecer arbitrarios; se mitiga declarándolos revisables y por su origen. Si el equipo los cambia, basta actualizar la matriz y `scripts/calidad/consolidar-calidad.mjs`.
- **Brechas documentales** (no inventadas): `requisitos/04` no define RNF para Mantenibilidad ni, por tanto, para Testabilidad e Interoperabilidad; se registran en [docs/calidad/trazabilidad.md](../../docs/calidad/trazabilidad.md) §4.

## 15. Hallazgo real: complejidad de la política de acceso

La medición de complejidad (`complexity`) encontró que `PoliticaAcceso.permitir` (módulo Usuarios) llega a **33**, con una única función y un `switch` que crece con cada módulo. Productos añadió 5 operaciones (cuatro comparten rama). No incumple el umbral de QA-03 (se evalúa en `src/modules/productos/`), pero es deuda de mantenibilidad sobre DA-06 y ADR-006. **Decisión**: no refactorizar ahora «para mejorar la métrica»; reevaluar una tabla de reglas por operación al incorporar el siguiente módulo (Inventario), si simplifica la política sin cambiar su comportamiento.
