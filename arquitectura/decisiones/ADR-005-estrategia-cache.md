# ADR-005: Estrategia de caché

## Estado

Aceptada

## Contexto

El Marketplace permitirá que múltiples clientes consulten productos,
catálogos, negocios y otra información que puede ser solicitada
frecuentemente.

Algunas de estas consultas pueden generar una carga considerable sobre
la aplicación y la base de datos cuando aumente la cantidad de usuarios.

Sin embargo, no toda la información del sistema puede almacenarse en
caché durante largos periodos.

En particular, la información relacionada con el inventario debe
mantenerse consistente para evitar mostrar o utilizar cantidades de stock
incorrectas durante una compra.

---

## Problema

Se necesita mejorar el rendimiento de las consultas frecuentes sin
comprometer la consistencia de la información crítica del Marketplace.

Por ejemplo:

```text
Catálogo
   ↓
Puede consultarse frecuentemente
   ↓
Caché puede ayudar al rendimiento
   ↓
Pero la información crítica no debe quedar desactualizada
```

Es necesario definir qué información puede almacenarse en caché, cuál no
y cómo se mantiene actualizada, de manera que el rendimiento mejore sin
afectar la consistencia del inventario ni el resultado de una compra.

---

## Decisión

Se utilizará una **estrategia de caché selectiva**, aplicada únicamente a
la información de consulta frecuente cuya desactualización temporal no
afecte la corrección de las operaciones del Marketplace.

La decisión establece los siguientes criterios:

- Se podrá almacenar en caché información de consulta frecuente y de baja
  variación, como el catálogo, la información de productos y los datos
  públicos de los negocios.
- La información almacenada en caché tendrá un tiempo de validez
  definido y se actualizará o invalidará cuando cambie la información
  original.
- La información crítica para la consistencia no se resolverá desde la
  caché al ejecutar operaciones de compra. En particular, la validación y
  la actualización del stock se realizarán siempre sobre la fuente
  principal de datos, según lo definido en ADR-003.
- La caché será un mecanismo auxiliar: su ausencia o falla no debe
  impedir el funcionamiento del sistema, que consultará la fuente
  principal.

La decisión es conceptual y no depende de una tecnología específica de
caché.

Conceptualmente:

```text
Consulta frecuente
(catálogo, productos, negocios)
        │
        ▼
¿Existe en caché y es válida?
   │                 │
  Sí                No
   │                 │
   ▼                 ▼
Respuesta        Consulta a la
desde caché      fuente principal
                      │
                      ▼
               Se almacena en caché
                      │
                      ▼
                  Respuesta

Operación de compra
(validación y actualización de stock)
        │
        ▼
Siempre sobre la fuente principal
```

---

## Criterios de uso de la caché

| Información | Uso de caché | Motivo |
| --- | --- | --- |
| Catálogo y productos | Permitido | Consulta frecuente y variación moderada. |
| Información pública de negocios | Permitido | Consulta frecuente y variación baja. |
| Stock en operaciones de compra | No permitido | Debe ser consistente (ADR-003). |
| Estado de pagos y pedidos en proceso | No permitido | Determina la continuidad de la compra. |

El stock mostrado al cliente en la consulta de catálogo puede ser
referencial; la confirmación de la compra siempre validará la
disponibilidad real.

---

## Actualización e invalidación

La información en caché se mantendrá actualizada mediante:

- Un tiempo de validez definido para cada tipo de información.
- La invalidación o actualización de la información cuando se modifique
  en su fuente original, por ejemplo al cambiar un producto o su precio.

La definición concreta de los tiempos de validez se realizará durante la
implementación, según el comportamiento observado de cada tipo de
información.

---

## Relación con Clean Architecture

Esta decisión se aplica siguiendo la organización definida en ADR-002:

- La **aplicación** define qué consultas pueden beneficiarse de la caché
  y la utiliza a través de una interfaz.
- La **infraestructura** implementa el mecanismo de almacenamiento en
  caché.
- El **dominio** no depende de la caché ni de su implementación.

---

## Drivers arquitectónicos relacionados

Esta decisión responde principalmente a:

- **DA-02 — Rendimiento**

También contribuye a:

- DA-01 — Escalabilidad, al reducir la carga sobre la aplicación y la
  base de datos cuando aumenta la cantidad de usuarios.
- DA-05 — Consistencia del inventario, al excluir el stock de la caché
  en las operaciones de compra.
- DA-06 — Mantenibilidad, al aislar el mecanismo de caché mediante una
  interfaz.

---

## Justificación

Las consultas de catálogo y productos son frecuentes y su resultado
cambia con menor frecuencia que el de otras operaciones. Almacenarlas en
caché reduce la carga sobre la aplicación y la base de datos y mejora el
tiempo de respuesta.

Aplicar la caché de forma selectiva evita su principal riesgo: servir
información desactualizada en operaciones donde la corrección es
crítica, como la disponibilidad del inventario.

Tratar la caché como un mecanismo auxiliar evita crear una nueva
dependencia crítica para el funcionamiento del sistema.

---

## Consecuencias

### Consecuencias positivas

- Mejora el rendimiento de las consultas frecuentes.
- Reduce la carga sobre la aplicación y la base de datos.
- Contribuye a la escalabilidad ante el aumento de usuarios.
- Mantiene la consistencia del inventario en las compras.
- Permite cambiar el mecanismo de caché sin afectar el dominio.

### Consecuencias negativas

- La información en caché puede estar temporalmente desactualizada.
- Requiere definir tiempos de validez y reglas de invalidación.
- Aumenta la complejidad de la aplicación.
- Requiere distinguir claramente qué información puede almacenarse en
  caché y cuál no.

---

## Relación con otros ADR

- **ADR-001 — Monolito Modular:** la caché se aplica a las consultas de
  los módulos, como catálogo y negocios, dentro de la misma aplicación.
- **ADR-002 — Clean Architecture:** define que el mecanismo de caché
  pertenece a la infraestructura y se usa mediante una interfaz.
- **ADR-003 — Consistencia del inventario:** establece que el stock en
  las operaciones de compra no se resuelve desde la caché.

---

## Trazabilidad

```text
DA-02
  ↓
ADR-005
  ↓
Consultas de catálogo, productos y negocios
  ↓
Interfaz de caché y mecanismo de almacenamiento
```
