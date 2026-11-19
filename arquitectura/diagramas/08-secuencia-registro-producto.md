# Diagrama 5 — Secuencia: registrar un producto (`POST /productos`)

**Pregunta que responde**: ¿qué ocurre, y en qué orden, cuando un vendedor registra un producto?

Cubre HU-09 (RF-11, RF-15, RF-16). Los participantes usan los nombres del código ([componentes de Productos](07-componentes-productos.md)). Las ramas `alt` son rechazos reales y cada una está cubierta por una prueba (ver tabla).

```mermaid
sequenceDiagram
    autonumber
    actor V as Vendedor<br/>(NEGOCIO_VENDEDOR)
    participant C as ProductosController
    participant GA as GuardiaAutenticacion
    participant GR as GuardiaRoles
    participant UC as RegistrarProducto
    participant N as NegocioDelActor<br/>(→ Negocios)
    participant P as PoliticaAcceso<br/>(Usuarios)
    participant A as RegistroEventosSeguridad<br/>(Auditoría)
    participant D as Producto<br/>(dominio)
    participant R as ProductoRepositorio
    participant DB as PostgreSQL

    V->>C: POST /productos {nombre, categoria, precio} + cookie de sesión
    C->>GA: ¿sesión válida?
    alt sin sesión válida o vencida
        GA->>A: ACCESO_RECHAZADO (SIN_SESION)
        GA-->>V: 401
    end
    GA-->>C: Actor {usuarioId, rol}
    C->>GR: ¿el rol es NEGOCIO_VENDEDOR?
    alt rol distinto
        GR->>A: ACCESO_RECHAZADO (ROL)
        GR-->>V: 403
    end
    C->>C: validar la forma del cuerpo (DTO con lista blanca)
    alt campos no declarados (negocioId, estado, publicado…) o tipos incorrectos
        C-->>V: 400
    end
    C->>UC: ejecutar(actor, datos)
    UC->>N: obtenerNegocioId(usuarioId)
    N-->>UC: negocioId o null
    UC->>P: permitir(actor + negocioId, REGISTRAR_PRODUCTO)
    alt el usuario no tiene negocio (PERTENENCIA)
        UC->>A: ACCESO_RECHAZADO (PERTENENCIA)
        UC-->>V: 403
    end
    UC->>D: Producto.registrar(negocioId de la sesión, datos)
    alt nombre vacío, categoría fuera de la lista o precio inválido
        D-->>V: 400 {errores por campo}
    end
    D-->>UC: Producto ACTIVO, no publicado
    UC->>R: guardar(producto)
    R->>DB: INSERT INTO productos
    DB-->>R: ok
    UC-->>C: VistaProducto
    C-->>V: 201 {id, negocioId, …, estado: ACTIVO, publicado: false}
```

## Qué demuestra y qué prueba lo respalda

| Paso | Decisión de arquitectura | Prueba |
|------|--------------------------|--------|
| 2–4 | Autenticación antes de cualquier caso de uso (ADR-006) | `tests/integration/productos/registro.e2e-spec.ts` (401) |
| 5–7 | Primera barrera por rol (presentación) | ídem (403, rol `CLIENTE`, `REPARTIDOR`, `ADMINISTRADOR`) |
| 8–9 | Validación de forma en la frontera; `negocioId` nunca es entrada | ídem (400) |
| 10–15 | **Decisión definitiva en el caso de uso**: rol y pertenencia con la política reutilizable; el negocio sale de la sesión, no del cuerpo (ADR-006, RNF-13) | `registrar-producto.spec.ts`, `politica-acceso.spec.ts` |
| 16–19 | Las reglas viven en el dominio (ADR-002) | `producto.spec.ts` |
| 20–22 | Persistencia detrás de un puerto; el `CHECK` de la base protege las invariantes | `repositorio.spec.ts` |

Evidencia de ejecución: [reports/quality/summary/jest-resultados.json](../../reports/quality/summary/jest-resultados.json).
