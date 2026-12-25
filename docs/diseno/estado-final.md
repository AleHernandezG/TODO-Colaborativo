# Estado final del rediseño

Cómo quedan las pantallas que se ven al cerrar el T-16, el 2026-12-25. Es la pareja de
[`estado-de-partida.md`](estado-de-partida.md): mismas columnas y mismo script. De las quince de
partida quedan diez, porque Recetas y Menú semanal están escondidas (ADR-0028), más Tu PIN, que no
existía.

Ninguna pantalla tiene pulsables por debajo de 48 dp, sin nombre, repetidos o fuera de pantalla, ni
textos aplastados, tampoco con la letra al 200 %. Lo único que marca el script es la separación entre
filas contiguas de una misma lista y un solape de 1 px por redondeo en Historial, explicados en cada
pantalla.

## Cómo se midió

- **Móvil:** emulador `agora-movil`, 420 dpi, 1080 × 2400 px (411,4 × 914,3 dp). La foto de partida es de
  un POCO F5 a 440 dpi, así que el número de pulsables que caben no es comparable al detalle. Los
  tamaños en dp sí.
- **Versión:** APK 1.3.1. Diez pantallas se midieron con el bundle local del código que luego se publicó
  como `01a2af14` (commit `c16660e`), y la bienvenida con el update ya puesto.
- **Datos:** la lista «E2E T165», con 12 miembros, 12 artículos en varios pasillos y varios gastos.
- **Variantes:** claro y oscuro, con la letra al 100 y al 200 %. El 115 % no se repitió: es un punto
  intermedio y los dos extremos pasan.
- **Herramienta:** `npm run inspect:screen`. A supermercado, Nuevo gasto, Historial y Gasto se llegó desde
  las pestañas: abiertas en frío por enlace enseñan la franja de «Los cambios de los demás no llegan
  solos», que en el uso normal no sale. Capturas y XML en `~/tools/capturas/2026-12/t167-<variante>/`,
  fuera del repo.

Las columnas se leen como en la foto de partida. «Separación < 8 dp» cuenta parejas de vecinos.

## Resumen

Cada celda es pulsables / por debajo de 48 dp / parejas a menos de 8 dp.

| Pantalla | Ruta | Partida, 100 % | Final, 100 % | Partida, 200 % | Final, 200 % |
| --- | --- | --- | --- | --- | --- |
| Lista | `/list` | 7 / 6 / 5 | 27 / 0 / 28 | 6 / 1 / 5 | 25 / 0 / 23 |
| Modo supermercado | `/shopping-mode` | 13 / 5 / 2 | 12 / 0 / 4 | 10 / 0 / 2 | 11 / 0 / 3 |
| Nuevo gasto | `/expenses/new` | 20 / 18 / 21 | 14 / 0 / 6 | 20 / 10 / 13 | 11 / 0 / 4 |
| Miembros | `/members` | 10 / 10 / 4 | 14 / 0 / 0 | 10 / 5 / 4 | 9 / 0 / 0 |
| Tu PIN | `/members/pin` | no existía | 6 / 0 / 0 | no existía | 6 / 0 / 0 |
| Gastos | `/expenses` | 6 / 6 / 0 | 12 / 0 / 0 | 5 / 1 / 0 | 7 / 0 / 0 |
| Historial | `/expenses/history` | 6 / 2 / 0 | 6 / 0 / 4 | 6 / 1 / 0 | 6 / 0 / 3 |
| Gasto | `/expenses/<id>` | 1 / 1 / 0 | 2 / 0 / 0 | 1 / 1 / 0 | 2 / 0 / 0 |
| Crear lista | `/create` | 5 / 2 / 0 | 6 / 0 / 0 | 5 / 0 / 0 | 6 / 0 / 0 |
| Unirse | `/join` | 5 / 2 / 0 | 6 / 0 / 0 | 5 / 0 / 0 | 6 / 0 / 0 |
| Bienvenida | `/` | 2 / 2 / 0 | 2 / 0 / 0 | 2 / 0 / 0 | 2 / 0 / 0 |

En la Lista y en Nuevo gasto la separación no baja a cero porque ahora hay más filas a la vista. En la
foto de partida el fallo eran controles distintos demasiado juntos.

Totales de las once pantallas:

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 107 | 0 | 0 | 42 | 0 | 0 |
| oscuro-100 | 107 | 0 | 0 | 42 | 0 | 0 |
| claro-200 | 91 | 0 | 0 | 33 | 0 | 0 |
| oscuro-200 | 91 | 0 | 0 | 33 | 0 | 0 |

El oscuro da lo mismo que el claro en todas. El contraste no lo mide este script: lo mira
`tokens.test.ts`.

## Pantalla por pantalla

### Lista (`/list`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 27 | 0 | 0 | 28 | 0 | 0 |
| oscuro-100 | 27 | 0 | 0 | 28 | 0 | 0 |
| claro-200 | 25 | 0 | 0 | 23 | 0 | 0 |
| oscuro-200 | 25 | 0 | 0 | 23 | 0 | 0 |

Las marcas son filas de artículos contiguas: la fila y su casilla tocan la fila de al lado. Cada fila mide 56 dp o más, y una línea separa cada fila de la siguiente. Una lista de filas pegadas es lo normal en Android; separarlas 8 dp dejaría huecos donde el toque no hace nada.

### Modo supermercado (`/shopping-mode`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 12 | 0 | 0 | 4 | 0 | 0 |
| oscuro-100 | 12 | 0 | 0 | 4 | 0 | 0 |
| claro-200 | 11 | 0 | 0 | 3 | 0 | 0 |
| oscuro-200 | 11 | 0 | 0 | 3 | 0 | 0 |

Filas contiguas dentro de cada pasillo. Los filtros ya no salen: miden 48 dp y tienen 8 o más entre ellos.

### Nuevo gasto (`/expenses/new`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 14 | 0 | 0 | 6 | 0 | 0 |
| oscuro-100 | 14 | 0 | 0 | 6 | 0 | 0 |
| claro-200 | 11 | 0 | 0 | 4 | 0 | 0 |
| oscuro-200 | 11 | 0 | 0 | 4 | 0 | 0 |

Filas contiguas del reparto, una por persona. El teclado ya no se abre al entrar.

### Miembros (`/members`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 14 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 14 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 9 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 9 | 0 | 0 | 0 | 0 | 0 |

Sin marcas.

### Tu PIN (`/members/pin`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 6 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 6 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 6 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 6 | 0 | 0 | 0 | 0 | 0 |

Sin marcas. La pantalla nació en el T-15, después de la foto de partida.

### Gastos (`/expenses`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 12 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 12 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 7 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 7 | 0 | 0 | 0 | 0 | 0 |

Sin marcas. Cada «Saldar» lleva el nombre de la persona y el importe.

### Historial (`/expenses/history`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 6 | 0 | 0 | 4 | 0 | 0 |
| oscuro-100 | 6 | 0 | 0 | 4 | 0 | 0 |
| claro-200 | 6 | 0 | 0 | 3 | 0 | 0 |
| oscuro-200 | 6 | 0 | 0 | 3 | 0 | 0 |

Filas contiguas. El script marca además un «se pisan» al 200 %, entre Panaderia y Farmacia: una acaba en el píxel 737 y la otra empieza en el 736. Es el redondeo de 1 px, no un solape que se vea o se toque.

### Gasto (`/expenses/<id>`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 2 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 2 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 2 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 2 | 0 | 0 | 0 | 0 | 0 |

Sin marcas.

### Crear lista (`/create`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 6 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 6 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 6 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 6 | 0 | 0 | 0 | 0 | 0 |

Sin marcas.

### Unirse (`/join`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 6 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 6 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 6 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 6 | 0 | 0 | 0 | 0 | 0 |

Sin marcas.

### Bienvenida (`/`)

| Variante | Pulsables | < 48 dp | < 44 dp | Separación < 8 dp | Repetidos | Aplastados |
| --- | --- | --- | --- | --- | --- | --- |
| claro-100 | 2 | 0 | 0 | 0 | 0 | 0 |
| oscuro-100 | 2 | 0 | 0 | 0 | 0 | 0 |
| claro-200 | 2 | 0 | 0 | 0 | 0 | 0 |
| oscuro-200 | 2 | 0 | 0 | 0 | 0 | 0 |

Sin marcas. Medida con la app recién limpiada, porque con una lista guardada no se puede llegar.

## Lo que lee TalkBack

Recorridas deslizando, con el texto que dice TalkBack sacado de su registro: Lista, supermercado, Gastos,
Nuevo gasto, Crear, Unirse y Bienvenida. Cada control se anuncia con su nombre y su papel, y un campo
vacío lee su nombre («Código de la lista. Cuadro de edición») en lugar del ejemplo.

Miembros, Tu PIN, Historial y Gasto no se recorrieron con TalkBack en el cierre.

## Lo que no se ha visto

- La app en inglés.
- El orden de «Quién debe a quién», con tus deudas primero: solo lo prueba un test.
- Nada propio de un fabricante, ni la llegada de una push: el emulador no los tiene.
