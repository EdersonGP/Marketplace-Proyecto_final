# Diagrama 7 — Flujo de pruebas, medición y evidencia de calidad

**Pregunta que responde**: ¿cómo pasa el código de «escrito» a «atributo de calidad validado con evidencia»?

Distingue **prueba** (¿es correcto?), **validación** (¿satisface el escenario?) y **medición** (¿cuánto vale el atributo?). Detalle de cada herramienta: [docs/calidad/herramientas-y-medicion.md](../../docs/calidad/herramientas-y-medicion.md).

Estado de cada herramienta (leyenda en la propia figura): **verde** = integrada y ejecutada con evidencia real · **gris discontinuo** = no incorporada a propósito (SonarQube/SonarCloud).

```mermaid
flowchart TB

    classDef ejec fill:#e6f6ec,stroke:#2f855a,color:#12351f
    classDef noinc fill:#f4f4f5,stroke:#9ca3af,stroke-dasharray:5 3,color:#6b7280
    classDef sal fill:#e8f1ff,stroke:#2b6cb0,color:#102a43

    codigo(["Código<br/>backend/src/ + migraciones"]):::sal

    subgraph PRUEBA["PRUEBA — ¿el comportamiento es correcto?"]
        direction TB
        t1["Unitarias · Jest<br/>dominio y casos de uso<br/>(puertos simulados)"]:::ejec
        t2["Integración / E2E de API · Jest + supertest<br/>HTTP + PostgreSQL real"]:::ejec
        t3["Concurrencia · Jest<br/>solicitudes simultáneas"]:::ejec
        t4["API desde fuera · Postman / newman<br/>colección de Productos"]:::ejec
    end

    subgraph VALIDACION["VALIDACIÓN — ¿satisface el requisito o escenario?"]
        direction TB
        v1["Contrato · OpenAPI + Jest + Ajv<br/>rutas, métodos, códigos y esquemas"]:::ejec
        v2["Autorización · Jest<br/>401 / 403 con dos negocios reales"]:::ejec
        v3["Seguridad dinámica · OWASP ZAP"]:::ejec
    end

    subgraph MEDICION["MEDICIÓN — ¿qué valor tiene el atributo?"]
        direction TB
        m1["Cobertura · Jest Coverage<br/>QA-04"]:::ejec
        m2["Análisis estático · ESLint<br/>errores, capas y módulos, complejidad<br/>QA-03"]:::ejec
        m3["Duplicación · jscpd<br/>QA-03"]:::ejec
        m4["Rendimiento y disponibilidad · k6<br/>p50 · p95 · p99 · throughput · errores<br/>QA-01 · QA-06"]:::ejec
        m5["SonarQube / SonarCloud<br/>NO INCORPORADO"]:::noinc
    end

    ev[("reports/quality/<br/>summary · coverage · maintainability<br/>performance · security · interoperability")]:::sal
    cons["npm run calidad:resumen<br/>compara cada resultado con su umbral"]:::sal
    matriz["Matriz de calidad<br/>PASS · FAIL · PENDIENTE"]:::sal
    qa(["Validación de atributos<br/>QA-01 … QA-06"]):::sal

    codigo --> t1 --> t2 --> t3 --> t4
    t2 --> v1
    t2 --> v2
    t4 --> v1
    codigo --> m2
    codigo --> m3
    t1 --> m1
    t2 --> m1
    t3 --> m1
    t2 --> m4
    t2 --> v3

    v1 --> ev
    v2 --> ev
    v3 --> ev
    m1 --> ev
    m2 --> ev
    m3 --> ev
    m4 --> ev
    t4 --> ev
    ev --> cons --> matriz --> qa
```

## Relación con los atributos

| Atributo | Prueba | Validación | Medición |
|----------|--------|------------|----------|
| QA-01 Rendimiento | — | — | k6 |
| QA-02 Seguridad | Jest + supertest | Autorización (Jest), ZAP | — |
| QA-03 Mantenibilidad | — | — | ESLint, jscpd |
| QA-04 Testabilidad | Jest | — | Jest Coverage |
| QA-05 Interoperabilidad | Postman | OpenAPI + Jest + Ajv | — |
| QA-06 Disponibilidad | `GET /salud` (Jest) | — | k6 |

Una celda vacía no es un olvido: ese atributo no se comprueba de esa manera. La semántica de `PENDIENTE` está en [reports/quality/README.md](../../reports/quality/README.md).
