# ADR-002: Clean Architecture

## Estado

Aceptada

## Contexto

El Marketplace está compuesto por diferentes módulos, como usuarios,
negocios, productos, inventario, carrito, pedidos, pagos y delivery.

Estos módulos contienen reglas de negocio que deben mantenerse
independientes de tecnologías concretas como frameworks, bases de datos
o servicios externos.

Además, el sistema debe poder evolucionar y permitir cambios tecnológicos
sin afectar innecesariamente las reglas principales del negocio.

---

## Problema

Se necesita definir una organización interna que permita separar las
reglas de negocio de los mecanismos utilizados para presentar información,
persistir datos e interactuar con servicios externos.

Una estructura fuertemente acoplada podría dificultar:

- El mantenimiento.
- Las pruebas.
- La evolución del sistema.
- El reemplazo de tecnologías.
- La incorporación de nuevas funcionalidades.

---

## Decisión

Se utilizará **Clean Architecture** como enfoque arquitectónico interno
del sistema.

La solución se organizará en capas con responsabilidades claramente
definidas:

```text
PRESENTACIÓN
      ↓
APLICACIÓN
      ↓
DOMINIO
      ↑
INFRAESTRUCTURA