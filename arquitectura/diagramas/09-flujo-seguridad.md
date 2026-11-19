# Diagrama 6 — Flujo de seguridad: autenticación, rol y pertenencia

**Pregunta que responde**: ¿cómo decide el sistema si una operación sobre productos se permite o se rechaza, y por qué unos rechazos son 401 y otros 403?

Aplica ADR-006 (DA-03): no basta con saber quién es el usuario; hay que comprobar su rol y que el recurso sea de su negocio. La verificación se hace dos veces: una **primera barrera** en la presentación y la **decisión definitiva** en el caso de uso (así se aplica sin importar cómo se invoque la operación).

```mermaid
flowchart TD

    classDef ok fill:#e6f6ec,stroke:#2f855a,color:#12351f
    classDef no fill:#fde8e8,stroke:#c53030,color:#4a0f0f
    classDef paso fill:#e8f1ff,stroke:#2b6cb0,color:#102a43
    classDef audit fill:#fff3cd,stroke:#b7791f,color:#3b2a05

    inicio(["Solicitud sobre /productos"]):::paso

    subgraph BARRERA["PRIMERA BARRERA — Presentación (guardias)"]
        a1{"¿Cookie de sesión<br/>válida y vigente?"}:::paso
        a2{"¿El rol es<br/>NEGOCIO_VENDEDOR?"}:::paso
    end

    subgraph DECISION["DECISIÓN DEFINITIVA — Aplicación (caso de uso + PoliticaAcceso)"]
        b1{"¿Rol permitido<br/>para la operación?"}:::paso
        b2{"¿Pertenencia?<br/>registrar: el usuario tiene negocio<br/>resto: el producto existe y es<br/>del negocio del usuario"}:::paso
    end

    c1{"¿Datos válidos?<br/>(forma en el DTO,<br/>reglas en el dominio)"}:::paso
    ejecutar["Ejecutar la operación<br/>(2xx)"]:::ok

    e401["401 Unauthorized<br/>«no sé quién eres»"]:::no
    e403r["403 Forbidden · motivo ROL<br/>«sé quién eres, tu rol no puede»"]:::no
    e403p["403 Forbidden · motivo PERTENENCIA<br/>«tu rol puede, pero este recurso no es tuyo»<br/>(igual si el producto no existe)"]:::no
    e400["400 Bad Request<br/>campos a corregir"]:::no

    ev1[("Auditoría:<br/>ACCESO_RECHAZADO<br/>SIN_SESION")]:::audit
    ev2[("Auditoría:<br/>ACCESO_RECHAZADO<br/>ROL")]:::audit
    ev3[("Auditoría:<br/>ACCESO_RECHAZADO<br/>PERTENENCIA")]:::audit

    inicio --> a1
    a1 -- "No" --> e401
    e401 --> ev1
    a1 -- "Sí" --> a2
    a2 -- "No" --> e403r
    a2 -- "Sí" --> b1
    b1 -- "No" --> e403r
    e403r --> ev2
    b1 -- "Sí" --> b2
    b2 -- "No" --> e403p
    e403p --> ev3
    b2 -- "Sí" --> c1
    c1 -- "No" --> e400
    c1 -- "Sí" --> ejecutar
```

## 401 frente a 403

| Código | Pregunta | Causa | Motivo en la auditoría | Qué hace el cliente |
|--------|----------|-------|------------------------|---------------------|
| **401** | ¿Quién eres? (autenticación) | Sin cookie, cookie inválida o sesión vencida | `SIN_SESION` | Iniciar sesión |
| **403** | ¿Puedes hacerlo? (autorización) | Rol incorrecto o recurso de otro negocio | `ROL` o `PERTENENCIA` | Nada: iniciar sesión de nuevo no lo resuelve |

## Decisiones que el diagrama hace visibles

- **Un producto ajeno y uno inexistente responden igual (403, nunca 404)**: devolver 404 permitiría a otro negocio descubrir qué identificadores existen. Prueba: `tests/integration/productos/consulta.e2e-spec.ts` (escenario 15).
- **Los rechazos siempre dejan un evento** con usuario (si existe), operación, motivo y fecha, sin datos del responsable más allá de su identificador. Prueba: `tests/integration/productos/eventos-seguridad.e2e-spec.ts` (15 eventos: 5 `SIN_SESION`, 5 `ROL`, 5 `PERTENENCIA`).
- **El rol y la pertenencia se leen en cada solicitud** (no se copian a la sesión): un cambio de rol rige desde la siguiente solicitud. Prueba: `tests/integration/productos/cambio-rol-y-negocio-desactivado.e2e-spec.ts`.

## Trade-off

| Favorece | Cuesta |
|----------|--------|
| Seguridad (QA-02): aislamiento entre negocios garantizado aunque se invoque el caso de uso por otra vía | Cada caso de uso consulta la política y, para operaciones sobre un producto, lee el producto y el negocio del actor antes de decidir (dos lecturas por solicitud) |
