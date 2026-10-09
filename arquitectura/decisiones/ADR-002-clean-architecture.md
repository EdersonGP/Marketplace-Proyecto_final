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
```

---

## Capas y responsabilidades

### Presentación

Es la capa encargada de la interacción con los usuarios y con los
clientes del sistema. Recibe las solicitudes, valida su forma básica,
las traduce hacia los casos de uso de la capa de aplicación y presenta
las respuestas.

No contiene reglas de negocio.

### Aplicación

Es la capa que coordina los casos de uso del sistema, por ejemplo la
creación de un pedido o la reserva de inventario.

Orquesta el trabajo del dominio y define las interfaces (puertos) que
requiere de la infraestructura, sin conocer sus implementaciones
concretas.

### Dominio

Es la capa central del módulo. Contiene las entidades, las reglas de
negocio y las invariantes propias del Marketplace.

No depende de frameworks, bases de datos ni proveedores externos.

### Infraestructura

Es la capa que provee los detalles técnicos: persistencia, integración
con servicios externos y demás mecanismos de soporte.

Implementa las interfaces definidas por las capas internas, de modo que
los detalles técnicos puedan reemplazarse sin modificar las reglas de
negocio.

---

## Dirección de dependencias

La dirección conceptual de las dependencias es la siguiente:

```text
PRESENTACIÓN
      │
      ▼
APLICACIÓN
      │
      ▼
DOMINIO
      ▲
      │
INFRAESTRUCTURA
```

Las reglas principales del dominio no deben depender directamente de
frameworks, bases de datos ni proveedores externos. Las capas externas
dependen de las internas y nunca al revés.

La infraestructura depende del dominio y de la aplicación mediante la
implementación de las interfaces que estas definen, lo que se conoce como
inversión de dependencias.

---

## Relación con el Monolito Modular

ADR-001 define la organización funcional del sistema mediante módulos.
ADR-002 define la organización interna de cada módulo mediante Clean
Architecture.

No son arquitecturas alternativas, sino decisiones complementarias: el
Monolito Modular establece la división por funcionalidades y Clean
Architecture establece la estructura interna y la dirección de
dependencias dentro de cada módulo.

Conceptualmente:

```text
        MONOLITO MODULAR
                │
     ┌──────────┼──────────┐
     │          │          │
 Usuarios     Pedidos   Inventario
     │          │          │
     ▼          ▼          ▼
        Clean Architecture
     │          │          │
        Presentación
        Aplicación
        Dominio
        Infraestructura
```

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-06 — Mantenibilidad**
- **DA-03 — Seguridad**

También contribuye indirectamente a:

- DA-01 — Escalabilidad.
- DA-02 — Rendimiento.
- DA-07 — Trazabilidad.

---

## Justificación

Clean Architecture permite separar las reglas de negocio de los detalles
tecnológicos. Las decisiones sobre frameworks, persistencia o servicios
externos quedan aisladas en la infraestructura y no condicionan el modelo
del dominio.

Esta separación facilita el mantenimiento, porque los cambios técnicos
se concentran en una capa específica, y facilita las pruebas, porque las
reglas de negocio y los casos de uso pueden verificarse sin necesidad de
una base de datos o de servicios externos.

También favorece la evolución del sistema, ya que los mecanismos de
persistencia o los servicios externos pueden sustituirse implementando
nuevamente las interfaces definidas, sin modificar el dominio ni los
casos de uso.

Finalmente, al concentrar las reglas de negocio en el dominio y los
casos de uso en la aplicación, se facilita aplicar de manera uniforme los
controles de seguridad y la trazabilidad de las operaciones.

---

## Consecuencias

### Consecuencias positivas

- Mayor separación de responsabilidades.
- Menor acoplamiento entre negocio e infraestructura.
- Mayor facilidad para realizar pruebas.
- Facilita la evolución tecnológica.
- Permite mantener reglas de negocio independientes.
- Facilita la evolución individual de los módulos.

### Consecuencias negativas

- Mayor cantidad de interfaces y abstracciones.
- Estructura inicial más compleja que una arquitectura directamente
  acoplada al framework.
- Requiere disciplina para mantener correctamente la dirección de
  dependencias.
- Puede generar código adicional para casos de uso y adaptadores.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** define los módulos dentro de los cuales
  se aplica Clean Architecture.
- **ADR-003 — Consistencia del inventario:** las reglas de consistencia
  del inventario se ubican en el dominio y se coordinan desde la capa de
  aplicación.
- **ADR-004 — Integración de pagos:** la comunicación con el proveedor de
  pagos se realiza mediante interfaces definidas por la aplicación e
  implementadas en la infraestructura.
- **ADR-006 — Autenticación y autorización:** los mecanismos técnicos de
  autenticación se aíslan en la infraestructura, mientras que las reglas de
  autorización se integran en los casos de uso.
