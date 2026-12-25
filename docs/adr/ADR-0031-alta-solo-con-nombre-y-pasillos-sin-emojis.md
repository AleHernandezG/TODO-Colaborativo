# ADR-0031: El alta pide solo el nombre, y los pasillos van sin emojis

- Estado: Aceptado (2026-12-25)
- Fecha: 2026-12-24
- Relacionado: [ADR-0014](ADR-0014-origen-de-la-foto-del-articulo.md),
  [ADR-0023](ADR-0023-foto-en-alta-de-articulos-y-portada-de-recetas.md),
  [ADR-0024](ADR-0024-modo-supermercado-y-categorias-de-articulos.md),
  [ADR-0028](ADR-0028-navegacion-por-pestanas.md),
  [ADR-0030](ADR-0030-alta-de-articulos-sin-sugerencias-del-catalogo.md)

## Contexto

El T-16.4 rehace la Lista y el modo supermercado según `DESIGN.md` y los bocetos, y se aparta de dos
ADR aceptados:

- ADR-0023, punto 1, puso Cámara y Galería en `AddItemBar`. En el boceto, la barra es un campo y un
  botón.
- ADR-0024 agrupa los pasillos «con emojis representativos». `DESIGN.md` no admite emojis como
  iconos, y TalkBack los lee en voz alta.

Alejandro aprobó las dos cosas con el plan del incremento, el 2026-12-24. El plan citaba ADR-0024,
pero no avisaba de que quitar la foto del alta contradice ADR-0023: lo encontró
`revisor-documentacion` al cerrar. Por eso salió como propuesto, y Alejandro lo aceptó el 2026-12-25.

## Alternativas

- **Dejar Cámara y Galería en la barra.** Cumple ADR-0023 y ahorra pasos a quien quiere foto. A
  cambio, la barra pone más controles delante de quien solo quiere escribir «leche».
- **Un botón de cámara junto al de añadir.** Un control más en la fila que más se usa, para algo
  opcional que ya está en el diálogo de cambiar.
- **Dejar los emojis en los pasillos y esconderlos a TalkBack.** Arregla la lectura, pero cada
  fabricante los dibuja a su manera y no siguen los colores de la app.

## Decisión

1. **`AddItemBar` pide solo el nombre.** El artículo entra con cantidad 1 y el pasillo deducido del
   nombre. Cantidad, pasillo y foto se cambian tocando la fila, en `EditItemDialog`.
2. **Los pasillos se enseñan con su nombre, sin emoji**, en la Lista, el modo supermercado y el
   selector de pasillo.
3. **`domain/`, `data/` y las mutaciones no cambian.** `addItem` sigue aceptando `imageUri`, así que
   un alta con foto que ya estuviera en la cola conserva su camino.

Sustituye el punto 1 de ADR-0023 y los emojis de ADR-0024. Lo demás de los dos sigue vigente: las
portadas de recetas, `usePickImage`, las categorías y su orden.

## Consecuencias

- Poner foto a un artículo nuevo cuesta más: añadirlo, tocar la fila y elegir la foto ahí. Era lo que
  ADR-0023 quería evitar, y pesa más desde que el catálogo no la pone sola (ADR-0030).
- Sin emojis se pierde una pista visual para encontrar un pasillo de un vistazo.
- La subida de foto en `addItem` y el campo `icon` de `ITEM_CATEGORIES` se quedan sin nadie que los
  use desde una pantalla.
- Volver atrás es un cambio de `presentation/`, por update y sin migración.

## Fuentes

- `AddItemBar.tsx`, `add-item.ts`, `item-category.ts` y `build-list-pdf-html.ts`, leídos el
  2026-12-24.
- `DESIGN.md`, apartado de iconos, y `docs/diseno/bocetos.html`.
- El plan del T-16.4 y su aprobación, en la sesión del 2026-12-24.
