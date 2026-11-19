# Diagrama 1 — Contexto (C4, nivel 1)

**Pregunta que responde**: ¿quién usa el Marketplace, para qué y con qué sistemas externos se relaciona?

El Marketplace es un único sistema (un Monolito Modular, ADR-001). La leyenda y los nombres oficiales están en [README.md](README.md).

```mermaid
flowchart LR

    classDef persona fill:#e8f1ff,stroke:#2b6cb0,color:#102a43
    classDef sistema fill:#2b6cb0,stroke:#1a4971,color:#ffffff
    classDef planificado fill:#f4f4f5,stroke:#9ca3af,stroke-dasharray:5 3,color:#6b7280

    cliente["<b>Cliente</b><br/>[Persona]"]:::persona
    vendedor["<b>Negocio / Vendedor</b><br/>[Persona]"]:::persona
    admin["<b>Administrador</b><br/>[Persona]"]:::persona
    repartidor["<b>Repartidor</b><br/>[Persona]<br/>el rol existe, sus funciones<br/>son PLANIFICADO"]:::planificado

    mkt["<b>Marketplace Multivendedor</b><br/>[Sistema · IMPLEMENTADO en parte]<br/>API REST sobre un Monolito Modular"]:::sistema

    pagos["<b>Proveedor de pagos</b><br/>[Sistema externo · PLANIFICADO]<br/>ADR-004"]:::planificado
    notif["<b>Servicio de notificaciones</b><br/>[Sistema externo · PLANIFICADO]"]:::planificado

    cliente -->|"Se registra, inicia sesión,<br/>gestiona su perfil y<br/>consulta negocios"| mkt
    vendedor -->|"Registra su negocio y<br/>gestiona sus productos<br/>(registrar, precio, activar, publicar)"| mkt
    admin -->|"Asigna y cambia roles"| mkt

    cliente -.->|"PLANIFICADO:<br/>busca productos, compra,<br/>consulta pedidos"| mkt
    vendedor -.->|"PLANIFICADO:<br/>inventario y pedidos"| mkt
    admin -.->|"PLANIFICADO:<br/>supervisa la plataforma"| mkt
    repartidor -.->|"PLANIFICADO:<br/>gestiona entregas"| mkt

    mkt -.->|"PLANIFICADO:<br/>solicita y valida pagos"| pagos
    mkt -.->|"PLANIFICADO:<br/>envía notificaciones"| notif
```

## Lectura

| Elemento | Estado | Respaldo |
|----------|--------|----------|
| Cliente, Negocio/Vendedor, Administrador (registro, sesión, perfil, roles, negocios, productos) | IMPLEMENTADO | Funcionalidades 001, 002 y 003 |
| Repartidor (rol) | El rol existe; sus funciones son PLANIFICADO | ADR-008 |
| Proveedor de pagos | PLANIFICADO, sin proveedor elegido | ADR-004 |
| Servicio de notificaciones | PLANIFICADO, sin proveedor elegido | SDD §12 |

Flechas continuas = comportamiento implementado hoy. Flechas discontinuas y nodos grises = diseño futuro, **no** existe en el código.
