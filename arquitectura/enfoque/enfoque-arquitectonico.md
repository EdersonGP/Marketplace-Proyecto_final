# Enfoque arquitectónico

## 1. Enfoque seleccionado

El sistema utilizará **Clean Architecture (Arquitectura Limpia)** como
enfoque para organizar internamente los módulos del Marketplace.

Este enfoque busca separar las reglas de negocio de los mecanismos
externos utilizados para presentar información, almacenar datos o
comunicarse con servicios externos.

La finalidad principal es mantener una estructura mantenible y permitir
que el sistema pueda evolucionar sin afectar innecesariamente las reglas
principales del negocio.

---

## 2. Objetivo

El objetivo de Clean Architecture es establecer una separación clara de
responsabilidades y controlar la dirección de las dependencias.

Las reglas principales del negocio deberán permanecer independientes de
los detalles tecnológicos.

De esta manera, tecnologías como frameworks, bases de datos o servicios
externos podrán modificarse sin afectar directamente el núcleo del
sistema.

---

## 3. Capas

La solución se organizará conceptualmente en cuatro capas:

```text
┌──────────────────────────────────────────┐
│              PRESENTACIÓN                │
│ Interfaces / API / Controladores         │
├──────────────────────────────────────────┤
│               APLICACIÓN                 │
│ Casos de uso / Interfaces                │
├──────────────────────────────────────────┤
│                 DOMINIO                  │
│ Entidades / Reglas de negocio            │
├──────────────────────────────────────────┤
│             INFRAESTRUCTURA              │
│ Persistencia / Servicios externos        │
└──────────────────────────────────────────┘
```
