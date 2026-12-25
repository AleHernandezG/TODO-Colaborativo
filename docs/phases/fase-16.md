# Fase 16: Rediseño de las pantallas

- **Fecha:** 2026-11-02 (abierta con el incremento 1)
- **Estado:** Paquete terminado el 2026-12-25, con los incrementos 1 a 7: las herramientas y la foto de
  partida, el diseño sin código, la navegación por pestañas, la Lista con el modo supermercado, gastos
  con miembros, la entrada (bienvenida, crear y unirse) y el cierre. El paquete tenía ocho incrementos y queda en siete al salir Recetas y Menú.
- **Commit:** `c16660e` el código del incremento 7, y el del cierre, que lo hace Alejandro.
- **Decisión de fondo:** [P-04](../plan/PREGUNTAS.md#p-04--alcance-y-orden-del-rediseño) y la
  ficha del T-16 en el [ROADMAP](../plan/ROADMAP.md). La navegación, en
  [ADR-0028](../adr/ADR-0028-navegacion-por-pestanas.md), aceptado el 2026-11-17.

---

## 1. Qué problema resuelve

El 2026-11-02, en el POCO con la letra al 115 %, la cabecera de la lista dejó el título en 19 px de
ancho y el selector de listas con él. Ningún test lo vio: Jest no pinta, Maestro buscaba un texto
que estaba en el árbol aunque no se viera, y `DESIGN.md` lo prohibía en un párrafo que nadie
comprobaba. Antes de rediseñar quince pantallas hacía falta poder medir una en el móvil y que un
test parase lo que se sale de los tokens. Este incremento monta las dos cosas y saca la foto de
cómo está todo antes de tocar nada.

## 2. Qué se hizo, por incrementos

### Incremento 1: herramientas y foto de partida

**`npm run inspect:screen`**, el script que mide la pantalla que esté delante en el Android.

- `scripts/inspect-screen.mjs` habla con `adb`: saca el árbol con
  `adb exec-out uiautomator dump /dev/tty`, la densidad (`wm density`), el tamaño (`wm size`), la
  escala de letra (`settings get system font_scale`), el modo oscuro (`cmd uimode night`), la
  `versionName` y la captura. Busca `adb` en el `PATH` o en `~/tools/platform-tools`, o en la
  variable `ADB`.
- `scripts/lib/screen-audit.ts` es la parte pura, sin Node, y la que lleva los tests: lee el XML,
  convierte a dp y marca lo que falla.
- uiautomator **deja fuera del XML** un texto de 0 px de ancho («Skipping invisible child»), que es
  justo lo que pasa con un texto aplastado. El script apunta la hora del móvil, hace el volcado y
  lee del logcat, desde esa hora, las líneas con la etiqueta `AccessibilityNodeInfoDumper`. Así salen «E2E PIN» y «Estás dentro como
  Ana», que en el XML no están.
- Marca, con los umbrales de P-02: pulsables (`clickable` o `long-clickable`) por debajo de 48 dp
  en ancho o alto, y aparte los que no llegan a 44, el valor de hoy de `minTouchTarget`;
  separaciones de menos de 8 dp entre dos pulsables; pulsables que se pisan, sin nombre para
  TalkBack, con la misma etiqueta o fuera de la pantalla; y textos aplastados (más estrechos que
  dos caracteres de la letra más pequeña). Un pulsable cortado por el borde del scroll no se mide:
  sale como aviso aparte.
- Lee la versión del pie (`v1.3.1 · <id>`) si está en pantalla.
- Sale con 0 si no marca nada, con 2 si marca y con 1 si no pudo medir.

**`src/shared/lib/__tests__/design-rules.test.ts`**, el test que caza los estilos fuera de
`DESIGN.md`. Recorre `src/app` y `src/features/*/presentation` y falla con:

- un número en `fontSize`, `gap`, un radio, `padding` o `margin` (el 0 vale);
- un hexadecimal, `rgb()` o `hsl()`;
- una clase con un color que no está en los tokens (`text-content-muted`, `bg-accent`), con un radio
  fuera de `sm`, `md`, `lg` y `full`, o con un valor arbitrario `-[...]`;
- un color de los tokens sin su pareja `dark:...-dark` en la misma cadena;
- `allowFontScaling={false}`.

Lo que ya estaba entra en `design-rules-exceptions.json`: 21 entradas y 93 líneas, una por fichero y
regla, con su recuento y un motivo que dice qué incremento del T-16 la quita. El test falla si una
línea sube, si aparece una línea en un fichero o regla nuevos, y también si una baja sin bajar el
número de la lista, para que nadie se olvide de apretar la tuerca.

**La foto de partida**, en [`docs/diseno/estado-de-partida.md`](../diseno/estado-de-partida.md),
con las capturas, los XML, los logcat y la salida del script en `~/tools/capturas/2026-11/`, fuera
del repo.

### Incremento 2: el diseño, sin código

El 2026-11-03. Lo único que toca `src/` es `src/theme/tokens.js`.

- **[`DESIGN.md`](../../DESIGN.md) reescrito.** Además de color, letra y forma, ahora dice cómo se
  navega y en cuántos toques se llega a cada cosa, qué cabecera lleva cada pantalla, qué componente
  de `src/shared/ui` crea cada incremento, qué hace el teclado, qué dice la franja de conexión en
  cada caso, la matriz de estados por pantalla, la tabla de iconos, el orden de TalkBack en la
  Lista y lo que manda con la letra al 200 %.
- **[ADR-0028](../adr/ADR-0028-navegacion-por-pestanas.md)**, propuesto: dos pestañas en la barra
  nativa, Lista y Gastos, con `NativeTabs` y los iconos de `expo-symbols`. Todo lo nativo ya está
  en el APK 1.3.1, así que va por update, sin la 1.4.0.
- **Los bocetos** en [`docs/diseno/bocetos.html`](../diseno/bocetos.html), publicados también como
  Artifact privado. Cada pantalla en claro, en oscuro y al 200 %, con una nota por decisión y el
  incremento que la pinta.
- **`tokens.js`** con tres tokens nuevos: `iconSize` (24), `rowMinHeight` (56 y 64 en el modo
  supermercado) y `tabLabelSize` (14). `minTouchTarget` sigue en 44 y lo sube el T-16.3. Ninguno
  se exporta todavía desde `@/theme`: lo hace el T-16.3 cuando los use.
- **Los prompts** de lo que sigue: el incremento 6 del T-15 con la pantalla del PIN dibujada, y del
  T-16.3 al T-16.7, renumerados.
- [P-05](../plan/PREGUNTAS.md#p-05--marca-de-pendiente-de-enviar-en-cada-fila), respondida el mismo
  día que se abrió: opción A, la marca en la fila.

Verificado en el PC; no hay prueba en el POCO porque no cambia nada que corra en el móvil. Los
números, en el apartado 3.

### Incremento 3: pestañas, cabecera y franja de estado (2026-12-24)

- **Dos pestañas**, Lista y Gastos, con `NativeTabs` en `src/app/(tabs)/`. Las URL `/list` y
  `/expenses` no cambian. El `_layout` espera a que se hidrate la lista activa antes de montarlas.
- **`AppHeader`** con el selector de listas, `Icon` (sobre `expo-symbols` 57.0.3), `IconButton`,
  `LoadingScreen` y **`StatusStrip`**, que sustituye a `OfflineBanner` y `RealtimeStatus`.
  `useConnectionState` decide qué dice la franja.
- **`useGoToTab`** es la única forma de ir a una pestaña desde fuera: cierra lo que haya encima y
  quita la bienvenida de la pila.
- **La tarjeta del código** pasa de Lista a la parte de arriba de Miembros, con Compartir como
  botón principal.
- **Fuera Recetas y Menú** (ADR-0028): sus rutas, sus enlaces y sus exportaciones. Las pantallas
  siguen en `features/`; para volver se reponen las rutas y las exportaciones.
- **Fuera las sugerencias del catálogo** (ADR-0030). El alta manda `catalogProductId` a `null`. Los
  artículos ya enlazados conservan su foto.
- `minTouchTarget` a 48 y el texto sobre `primary` a AA (fallo 23): 6,70 en claro y 7,53 en oscuro.
- «Ir a comprar» pasa a la última fila de la lista.
- `design-rules-exceptions.json` baja de 21 entradas y 93 líneas a 18 y 89.
- Los puntos 4, 5 y 6 del incremento 7 del T-15 quedan hechos aquí. El 6 no estaba en el prompt: el
  atrás del sistema en modo supermercado vuelve a Lista, y con el diálogo abierto lo cierra antes.

### Incremento 4: la Lista y el modo supermercado (2026-12-24)

No cambian `domain/`, `data/` ni las mutaciones. Tampoco hay nada nativo: va por update a la 1.3.1.

- **La fila** es `ListRow`, de `src/shared/ui`: 56 dp en la Lista y 64 en el modo supermercado. En la
  Lista la casilla marca y el resto de la fila abre `EditItemDialog`; en el supermercado la fila
  entera marca. Un artículo sin foto no deja hueco, y la Lista no enseña precios.
- **La marca de pendiente** (P-05): `useQueuedItemIds` mira con `useMutationState` las mutaciones de
  artículos que siguen en la cola de esa lista, y la fila lleva el reloj y «Se enviará al recuperar la
  conexión» hasta que el servidor contesta.
- **`AddItemBar`** es el nombre y un botón `+`. Entra con cantidad 1 y el pasillo se deduce del
  nombre; los dos se cambian luego en `EditItemDialog`.
- **`EditItemDialog`**: Nombre, Cantidad, Pasillo, la foto y «Borrar de la lista».
- **Los comprados** se pliegan en «Comprados (n)» y «Por pasillos» es un chip en la cabecera
  «Por comprar · n».
- **Cargando, vacío, sin caché y error** son cuatro casos distintos en las dos pantallas. Antes el
  modo supermercado enseñaba «vacío» cuando la carga fallaba.
- **Atrás y la cruz del modo supermercado** hacen lo mismo: si se ha marcado algo en esa visita
  sale el diálogo de fin de compra, y si no, se vuelve sin preguntar.
- **En `src/shared/ui`**, cinco componentes nuevos: `ListRow`, `EmptyState`, `ErrorState`, `Chip` y
  `LoadingState`. `IconButton` gana la variante `primary`; `Button`, un icono y la variante
  `text`; `ScreenHeader`, la cruz; e `Input`, la etiqueta oculta.
- `design-rules-exceptions.json` baja de 18 entradas y 89 líneas a 13 y 29, sin ninguna de estas dos
  pantallas.
- `camino-feliz.yaml` y `cola-offline.yaml`, desfasados desde la fase 15, vuelven a valer.

### Incremento 5: gastos y miembros (2026-12-25)

No cambian `domain/` ni las mutaciones. Tampoco hay nada nativo: va por update a la 1.3.1.

- **Gastos** abre por tu saldo dicho en palabras, y debajo quién debe a quién, con «Saldar» en cada
  fila. Los movimientos recientes salen de la pantalla: están en Todos los gastos. «Quién ha puesto qué»
  desaparece, y con él lo que ha puesto y el saldo de cada persona, que ya no se ven en ningún sitio
  (P-08).
- **Nuevo gasto** es una pantalla sin teclado al entrar: el importe primero, quién pagó en un selector
  de una línea, entre quiénes se reparte y Guardar en la `ActionBar`. Los errores salen debajo de su
  campo y se van al corregirlo.
- **Todos los gastos** agrupa por mes y año. Una liquidación lleva icono y la palabra «Liquidación», y
  al tocarla abre un diálogo desde el que se borra.
- **Gasto** enseña la cifra en `text-4xl` y Borrar abajo, en `danger`, con «Deshacer» en el aviso. Lo
  que apuntó otra persona no lleva botón: dice «Solo puede borrarlo quien lo apuntó.» (ADR-0005).
- **La marca de pendiente** llega a los gastos: `useQueuedExpenseIds`, sobre `useQueuedIds` de
  `src/shared/hooks`, que ahora usan también los artículos.
- **Miembros**: quien es admin tiene un solo control por persona, «Opciones de Bea», con sus acciones en
  un diálogo y quitar aparte, en `danger`. Tu fila lleva «Tu PIN». El invitado dice «Sin la app, solo en los gastos» y la presencia va en texto.
- **Cargando, vacío, sin caché y error** son casos distintos en las cinco pantallas. Lo decide
  `useReads` y lo pinta `ReadsGate`; si hay caché y la recarga falla, se ven los datos y el error.
- **La lista de miembros se guarda en disco** (`meta: { persist: true }`), así que Miembros y Nuevo gasto
  abren sin red tras un arranque en frío.
- **El canal y la presencia** se leen de dos stores (`members-channel-store.ts`, `viewers-store.ts`) que
  rellena quien ya los tenía abiertos. Ninguna pantalla nueva abre un canal, y `<MembersRealtime />`
  sigue en la raíz.
- **En `src/shared/ui`**: `Avatar`, `SelectField` y `ReadsGate`. `Dialog` y `PickerDialog` tienen tope de
  alto; en el segundo, «Cerrar» pasa a ser un botón de texto y se puede bloquear. `Input` gana el tamaño grande con sufijo, `ListRow` el modo
  apilado y `StatusStrip` el texto propio sin red.
- `design-rules-exceptions.json` baja de 13 entradas a 7, todas de recetas y menú.
- Del incremento 8 del T-15 quedan hechos los mensajes interpolados de miembros (bloque 2) y el error de
  `MembersScreen` que se confundía con «vacío» (bloque 3).

### Incremento 6: bienvenida, crear y unirse (2026-12-25)

No cambian las RPC, `data/` ni los seis estados de `join_community`. Tampoco hay nada nativo: va por
update a la 1.3.1.

- **Bienvenida**: dos botones de 48 dp a todo el ancho en la `ActionBar`, con el pie de la versión
  debajo. Si no se pueden buscar tus listas de antes, una tarjeta lo dice con «Reintentar» y los dos
  botones siguen valiendo.
- **Crear y Unirse** son un formulario sin teclado al entrar, con la acción en la `ActionBar`.
  «Siguiente» en el teclado pasa al campo que toca, y un error lleva la pantalla hasta su campo.
- **`domain/join-rejection.ts`** decide qué campo y qué mensaje le toca a cada estado de unirse. Es
  puro y tiene su test.
- **`readJoinCode`** saca el código de lo que se pegue, aunque sea el mensaje entero de invitación, lo
  enseña en grupos de 3 y 4, y avisa si se teclea una O, un 0, una I o un 1.
- **`useCreateCommunity` y `useJoinCommunity`** llevan `mutationKey` y `networkMode: 'always'`: sin red
  no se encolan, y dos toques seguidos no mandan dos altas.
- **Salir mientras se envía** no cancela nada. Si sale bien se entra en la lista y un aviso lo dice; si
  sale mal, también.
- **`ShowDigitsToggle`**, «Mostrar las cifras», en los dos formularios.
- **En `src/shared`**: `useMountedRef`, `ref` en `Input`, el texto de carga del `Button` ya no se
  sale, y `SnackbarHost` deja cada aviso entre 5 y 15 segundos según lo largo que sea.
- Los cuatro flujos de `.maestro/` citan los textos nuevos. `design-rules-exceptions.json` sigue en 7
  entradas: ninguna era de estas pantallas.

### Incremento 7: cierre del rediseño (2026-12-25)

Una pasada por las once pantallas que se ven, los arreglos pequeños que salieron y el cierre. No cambian
`domain/`, `data/`, el esquema ni las RPC, y no hay nada nativo: va por update a la 1.3.1.

- **Tus deudas, las primeras** en «Quién debe a quién» (P-09). Se ordena en `use-expense-summary.ts`, y
  dentro de cada grupo se respeta el orden que calcula `domain/`.
- **`Input` pinta su ejemplo aparte.** Ya no usa el `placeholder` nativo, que TalkBack leía en lugar del
  nombre del campo. Es un texto encima, escondido a la accesibilidad.
- **`Dialog` apila sus botones con la letra grande** sin que se lo pida quien lo usa. Lo ganan
  `EditItemDialog` y el de fin de compra.
- **Crear y Unirse quitan el aviso de sin conexión al volver la red**, solo cuando es seguro que no salió
  nada del móvil. Si no se sabe, el aviso se queda.
- **Tu PIN** usa `ShowDigitsToggle`, su botón dice «Enviando el PIN…» y carga con `LoadingState`.
- **Retoques de `DESIGN.md`**: 12 dp en vez de 7 entre los botones del selector y los de la foto, el icono
  `check` en lugar de un `✓` escrito, el indicador de `ItemImage` con color del tema y «Volver» en vez de
  «Atrás» en Gastos.
- `design-rules-exceptions.json` se queda en sus 7 entradas (20 líneas), todas de recetas y menú. Ningún
  flujo de `.maestro/` citaba los textos que cambian.

Cómo queda cada pantalla, medida y con sus marcas explicadas, en
[`estado-final.md`](../diseno/estado-final.md).

## 3. Verificación

**En el POCO F5**, el 2026-11-03, con la 1.3.1 y el update `01a19e5d` (pie `v1.3.1 · 01a19e5d`):

- Las quince pantallas medidas con `npm run inspect:screen` en claro y oscuro al 100 %, claro al
  115 % y al 200 %, y oscuro al 200 % en lista, modo supermercado y gastos. Más la parte de abajo
  de la lista al 100 %. El resultado está en
  [`estado-de-partida.md`](../diseno/estado-de-partida.md).
- Se repitieron dos medidas que salieron mal: Crear al 200 %, que pilló la cortina de
  notificaciones, y la lista en oscuro al 200 %, que salió desplazada. Repetidas dan lo mismo que su
  pareja en claro.
- El script caza los tres casos de la fase 15, apartado 14: los 44 dp con 3,3 dp de separación en
  Miembros, «Hacer admin» repetido cuatro veces y el título de la lista aplastado a 19 px (más dos
  textos a 0 px que solo salen del logcat).
- La bienvenida solo sale sin sesión. Con el OK de Alejandro se lanzó `adb shell pm clear` sobre la
  app (borra la sesión anónima, la caché y la cola del móvil, no toca Supabase), se midió desde el
  lanzador y se volvió a entrar en «E2E PIN» como Ana con su PIN. `pm clear` también resetea los
  permisos: Android volvió a pedir el de notificaciones y se aceptó.
- Ajustes del móvil antes de empezar: `font_scale` 1.15, modo oscuro activado,
  `stay_on_while_plugged_in` 0 y `screen_off_timeout` 600000. Durante la medida se puso
  `stay_on_while_plugged_in` a 7. Al terminar se dejaron los cuatro como estaban y se comprobaron
  con `settings get` y `cmd uimode night`.

**En el PC:**

- `npm run lint`: 0 errores y los 9 avisos que ya estaban. `npm run typecheck`: limpio.
  `npm run test:coverage`: 74 suites y 530 tests en verde, 91,45 % de líneas en lo que mide `jest.config.js`.
  Son 20 más que los 510 de la fase 15: 16 de `screen-audit` y 4 de `design-rules`.
- `scripts/__tests__/screen-audit.test.ts`: 16 tests contra volcados reales del POCO en
  `scripts/__fixtures__/`.
- `design-rules.test.ts` en verde con la lista de excepciones, y tres sondas que se quitaron
  después: un `fontSize: 13` en `src/app/create.tsx`, que no tiene excepción, falla con «1 línea(s)
  nueva(s)»; el mismo en `MovementsScreen.tsx`, que tiene una, falla con «2 líneas y la lista admite
  1»; y subir esa entrada a 2 sin tocar el código falla con «quedan 1 líneas. Baja la lista de 2 a
  1».

**Incremento 2, en el PC**, el 2026-11-03:

- `npm run lint`: 0 errores y los mismos 9 avisos. `npm run typecheck`: limpio.
  `npm run test:coverage`: 74 suites y 530 tests, 91,45 % de líneas, igual que al cerrar el
  incremento 1. `tokens.test.ts` sigue en verde con los tres tokens nuevos.
- Los bocetos abiertos en el navegador a 412 dp de ancho, en claro, en oscuro y con la letra al
  200 %, y su script pasado por `node --check` tras los arreglos del revisor.

**Incremento 3, en el emulador `agora-movil`** (Android 14, 411 dp, APK 1.3.1), el 2026-12-24. El
bundle se exportó con `npx expo export` y se puso a mano en lugar del update que tenía la app, así
que **el pie seguía diciendo `v1.3.1 · 01a1a227`**. Que el update llegue por aire se comprueba tras
el `eas update`.

- **Pestañas y atrás:** desde Gastos vuelve a Lista y desde Lista sale. En modo supermercado, atrás
  cierra el diálogo y otro atrás vuelve a Lista. Cambiar de lista con Gastos abierto deja Gastos de
  la otra.
- **Notificación simulada** de otra lista: cambia la activa y abre Gastos sin apilar. En frío, con
  `/recipes/abc`, abre la Lista de su comunidad. Con un `communityId` desconocido se queda en la
  activa.
- **Franja:** sin red sale al momento. Con el servidor cortado, «Comprobando» a los 2-4 s y «No se
  llega al servidor» con su código a los 12-13 s. Con el canal caído, el aviso de Realtime.
- **`inspect:screen`**, 18 medidas (Lista, Gastos y Miembros al 100, 115 y 200 %, claro y oscuro):
  Gastos y Miembros salen con 0, y Gastos también al 200 % con la franja encendida. Lista sale con 2
  por su cuerpo: a unos tamaños u otros, el selector de vista de 31,6 dp, la categoría de 42,7 dp,
  separaciones de 6,9 a 7,2 dp y dos textos que se salen al 200 %. Nada de la cabecera ni de la
  barra. Es del T-16.4. Tras los arreglos de
  la revisión se repitieron seis (claro al 100 % y oscuro al 200 %), con el mismo resultado.
- **Flujos de Maestro:** `pin-unirse` entero en cuatro tramos, con la aserción de Ana, y
  `pin-cambiar` en cinco. Corrieron antes de los últimos arreglos de `revisor-interfaz`.
- **No comprobado:** que llegue una push de verdad (el emulador no registra token), TalkBack, lo
  propio de HyperOS, los ~392 dp de ancho del POCO y dos móviles a la vez.

**Incremento 3, en el PC:** typecheck limpio, lint con 0 errores y 8 avisos, `test:coverage` con 90
suites y 654 tests y 91,91 % de líneas (al empezar, 83 y 623), `test:hooks` 217/217, `test:rls`
113/113 antes y después, y `npm ci --dry-run` y `expo export` sin error. Diez roturas a propósito,
cada una cazada por su test: la `key` de las dos pestañas, `replace` y `dismissAll` de `useGoToTab`,
la carga que se atasca, la región viva, la ruta de la notificación, el alta sin enlace al catálogo,
`backBehavior` y la espera a la hidratación.

**Cómo probar el incremento 3 a mano**, tras el `eas update` y con la app abierta dos veces:

1. El pie de Lista enseña el id del update nuevo, no `01a1a227`.
2. Hay dos pestañas, Lista y Gastos, y nada lleva a Recetas ni a Menú. Atrás desde Gastos vuelve a
   Lista; desde Lista sale.
3. Escribe «agua» y añade: entra tal cual, sin nada debajo del campo.
4. Con Gastos abierto, cambia de lista en la cabecera: sigue en Gastos, con los de la otra.
5. Activa el modo avión: la franja dice «Sin conexión. Lo que cambies se enviará al recuperarla.»
6. Abre Miembros: arriba está el código, con Compartir como botón principal.

**Incremento 4, en el emulador `agora-movil`** (Android 14, 411 dp, APK 1.3.1), el 2026-12-24, con el
bundle puesto a mano y el pie todavía en `v1.3.1 · 01a2a9c0`, el del T-16.3. El update se publicó el
2026-12-25 y se vio ese día con su pie, `v1.3.1 · 01a2ace1` (más abajo, «Con el update publicado»).

`inspect:screen`, antes y después. Lo de antes se midió en el emulador con el T-16.3; el POCO del
T-16.1 daba 6 pulsables por debajo de 48 dp en la Lista y 5 en el supermercado.

| Pantalla y letra | Pulsables | Menos de 48 dp | Menos de 44 dp | Separaciones de menos de 8 dp |
| --- | --- | --- | --- | --- |
| Lista, 100 % | 31 → 17 | 3 → 0 | 3 → 0 | 18 → 9 |
| Lista, 200 % | 25 → 17 | 2 → 0 | 0 → 0 | 14 → 9 |
| Supermercado, 100 % | 11 → 9 | 3 → 0 | 3 → 0 | 2 → 1 |
| Supermercado, 200 % | 9 → 9 | 0 → 0 | 0 → 0 | 2 → 1 |

Las ocho medidas de después (claro y oscuro) no marcan pisados, sin nombre, repetidos, fuera de
pantalla ni aplastados. El script sigue saliendo con 2 por las separaciones, que son filas contiguas a
todo el ancho y la casilla frente a la fila de al lado (3,4 y 4,6 dp). Las filas de una lista se tocan
a propósito: miden 56 y 64 dp de alto, y separarlas gastaría pantalla sin ganar puntería.
Capturas y JSON en `~/tools/capturas/2026-12/`, con prefijo `t164-`.

- **Con red:** añadir, marcar, editar, borrar y Deshacer.
- **Sin red:** los cambios entran en la cola con su marca, siguen al cerrar y reabrir la app, y al
  volver la red se envían sin duplicados. Un borrado sin red reaparece con su marca al reabrir y se
  va cuando se envía.
- **Servidor cortado con caché:** el cambio se deshace y sale el error, con la franja encendida.
- **Sin caché:** sin red dice «Sin conexión y todavía no hay ninguna lista guardada en este móvil.».
  Con el servidor cortado, «Cargando la lista…», la franja con «(unreachable)» y el error con
  «Reintentar» a los 173 s en la Lista y 167 s en el supermercado. Nunca dice que la lista está vacía.
- **Atrás y la cruz**, con marcados y sin ellos, y «Cancelar» deja en la pantalla. El supermercado
  vacío, en claro y oscuro.
- **200 artículos** (`scripts/seed-200-items.mjs`, ya limpiados):

  | Qué | Fotogramas | Con tirón | p95 |
  | --- | --- | --- | --- |
  | Desplazar la Lista | 333 | 1 (0,30 %) | 18 ms |
  | Desplazar el supermercado | 330 | 2 (0,61 %) | 18 ms |

  Marcar un artículo: 18 fotogramas, p50 de 20 ms, p90 de 23 y p99 de 32.
- **Letra al 200 %** con un nombre de 40 caracteres, en la fila y en el diálogo.
- **Fotos:** un artículo sin foto, uno con la del catálogo y uno con foto propia desde la galería.
- **TalkBack 14.2:** cada fila es una parada, el doble toque la marca y Acciones ofrece «Cambiar» y
  «Borrar». Deshacer se anuncia, el alta añade y el supermercado lee sus encabezados y el progreso. El
  diálogo de edición se lee entero, después de las dos pestañas.
- **Maestro:** `camino-feliz` y `cola-offline` pasan por tramos, sin el `clearState` ni la bienvenida
  del principio, porque borran el bundle puesto a mano. El segundo falló la primera vez (apartado 5).
- **No comprobado:** Hacer foto con la cámara, el diálogo de fin de compra con TalkBack, HyperOS y dos
  móviles a la vez.

**Con el update publicado**, el 2026-12-25 en el mismo emulador: grupo
`ea110018-34eb-4049-9d70-3d83b7866082`, commit `80e0465`.

- El update baja en la primera apertura y a la segunda el pie dice `v1.3.1 · 01a2ace1`.
- `camino-feliz` y `cola-offline` pasan de principio a fin, bienvenida incluida, y el pie sigue en
  `01a2ace1` al acabar cada uno. El `clearState` del YAML se cambió por un `pm clear` y una apertura
  previa que baja el update: tal cual, borra el update descargado y el flujo recorre el bundle del APK.
  Los ficheros de `.maestro/` no cambian.
- La Lista y el modo supermercado, en claro y con la letra al 100 %, se ven igual que con el bundle
  puesto a mano. El resto de variantes no se repitió.
- Al empaquetar, Expo carga el `.env` entero y lista `SUPABASE_SECRET_KEY` entre lo cargado. Se buscó en
  `dist/`: el nombre solo sale en comentarios de la librería de Supabase, dentro de los `.map`, y el
  prefijo `sb_secret_` de los bundles es el que la librería usa para reconocer una clave. La clave no va
  en el update.

Capturas en `~/tools/capturas/2026-12/`, con prefijo `t164-update-`.

**Incremento 4, en el PC:** typecheck limpio, lint con 0 errores y los 8 avisos que ya estaban,
`test:coverage` con 94 suites y 684 tests y 91,91 % de líneas (al empezar, 90 y 654), y
`npx expo export --platform android` sin error. `test:rls`, `test:realtime` y `test:hooks` no se
lanzaron: no cambia la base, los canales ni los hooks.

**Cómo probar el incremento 4 a mano**, tras el `eas update` y con la app abierta dos veces:

1. El pie de Lista enseña el id del update nuevo, no `01a2a9c0`.
2. Escribe «leche» y pulsa `+`: entra sola, con cantidad 1. Tócala: se abre el diálogo con Nombre,
   Cantidad, Pasillo, la foto y «Borrar de la lista».
3. Marca la casilla: baja a «Comprados (1)», plegado.
4. Bórrala desde el diálogo y pulsa «Deshacer»: vuelve.
5. Activa el modo avión y añade «pan»: la fila dice «Se enviará al recuperar la conexión». Cierra la
   app del todo y ábrela: sigue ahí con su marca. Quita el modo avión: la marca se va y hay un solo pan.
6. En la última fila, «Ir a comprar». Atrás sin marcar nada vuelve a la Lista. Entra otra vez, marca
   uno y pulsa atrás: pregunta si se termina la compra.

**Incremento 5, en los emuladores `agora-movil` y `agora-tableta`** (Android 14, APK 1.3.1), el
2026-12-25, con el bundle puesto a mano y el pie todavía en `v1.3.1 · 01a2ace1`, el del T-16.4. El
update se publicó ese día y se vio en `agora-movil` a la segunda apertura, con el pie
`v1.3.1 · 01a2ad58`: Gastos, Miembros y atrás. El resto de la lista de abajo no se repitió con él.

`inspect:screen`, antes (el POCO, T-16.1) y después (el emulador). «Repetidos» son controles que se
anuncian igual. La lista de prueba no es la misma, así que el número de pulsables no se compara: tenía
12 miembros y 4 movimientos.

| Pantalla y letra | Pulsables | Menos de 48 dp | Separaciones de menos de 8 dp | Repetidos |
| --- | --- | --- | --- | --- |
| Gastos, 100 % | 6 → 8 | 6 → 0 | 0 → 0 | 1 → 0 |
| Nuevo gasto, 100 % | 20 → 13 | 18 → 0 | 21 → 5 | 5 → 0 |
| Todos los gastos, 100 % | 6 → 5 | 2 → 0 | 0 → 3 | 0 → 0 |
| Gasto, 100 % | 1 → 2 | 1 → 0 | 0 → 0 | 0 → 0 |
| Miembros, 100 % | 10 → 14 | 10 → 0 | 4 → 0 | 1 → 0 |
| Gastos, 200 % | 5 → 7 | 1 → 0 | 0 → 0 | 1 → 0 |
| Nuevo gasto, 200 % | 20 → 10 | 10 → 0 | 13 → 3 | 5 → 0 |
| Todos los gastos, 200 % | 6 → 5 | 1 → 0 | 0 → 2 | 0 → 0 |
| Gasto, 200 % | 1 → 2 | 1 → 0 | 0 → 0 | 0 → 0 |
| Miembros, 200 % | 10 → 9 | 5 → 0 | 4 → 0 | 1 → 0 |

En oscuro sale lo mismo que en claro en las diez. No hay textos aplastados, controles sin nombre ni nada
fuera de pantalla. Lo que marca son filas de una lista que se tocan, con el mismo criterio que en el
incremento 4, y un «se pisan» en Todos los gastos al 200 % que es un píxel de redondeo entre dos filas.
Capturas en `~/tools/capturas/2026-12/t165-{claro,oscuro}-{100,200}/`.

- **Con red:** un gasto con coma y otro con punto, 0,01 € y 9999,99 €, saldar, borrar y Deshacer.
- **Sin red:** el gasto entra en la cola, el aviso dice «Farmacia: se enviará al recuperar la conexión.»,
  la marca sigue tras matar la app y, al volver la red, se envió una sola vez.
- **Miembros encima de Gastos y atrás**, sin que se cierre la app. Añadir un invitado, quitar a Bea y
  verla después en saldos, movimientos y detalle con «Ya no está en la lista». Sin red, añadir y quitar
  dicen «Sin conexión. No ha cambiado nada.»
- **12 miembros y un nombre de 40 caracteres**, en el reparto y en «¿Quién pagó?», también al 200 %.
- **Dos aparatos:** «Panaderia», 24,00 €, creado en el móvil, apareció solo en la tableta y su saldo pasó
  de «Estás al día» a «Debes 2,00 €». Miembros del móvil dijo «Viendo la lista ahora» de Carla.
- **Servidor cortado y sin caché:** cargando con la franja y, a los 57 s, el error con «Reintentar» en
  Gastos y Miembros. Nunca «no hay gastos». Al volver el servidor se recuperó solo; el botón no se pulsó.
- **TalkBack:** lee «Tu saldo: Te deben 5019,37 €», «Dani, te debe 2494,13 €» y «Saldar con Dani,
  2494,13 €. Botón». Se leyó en su propio aviso en pantalla.
- **PIN:** restablecer el de otra persona desde sus opciones, con atrás sin perder el temporal, y cambiar
  el propio. `pin-cambiar.yaml` está corregido para la pantalla nueva, pero **no se lanzó entero**.
- **No comprobado:** la push, HyperOS, TalkBack en los diálogos nuevos y la app en inglés.

**Incremento 5, en el PC:** typecheck limpio, lint con 0 errores y 7 avisos, `test:coverage` con 103
suites y 713 tests y 91,91 % de líneas (al empezar, 94 y 684), `test:rls` 113/113, `test:realtime` 18/18
y `test:hooks` 217/217. `npm ci --dry-run` y `expo export` sin error. Se rompieron a propósito 33 líneas,
de una en una, y cada una la cazó su test.

**Cómo probar el incremento 5 a mano**, tras el `eas update` y con la app abierta dos veces:

1. El pie de Lista enseña el id del update nuevo, no `01a2ace1`.
2. Gastos abre por «Tu saldo». «Nuevo gasto» no saca el teclado solo. Guarda sin rellenar: sale un error
   debajo de cada campo.
3. Escribe `10,5`, pon «Farmacia» y guarda: son 10,50 €.
4. Con el modo avión, apunta otro: el aviso dice que se enviará. Cierra la app y ábrela: sigue con su
   marca. Quita el modo avión: la marca se va y hay uno solo.
5. En una deuda, «Saldar» y confirmar. En Todos los gastos sale como «Liquidación»: tócala, bórrala y
   pulsa «Deshacer».
6. Miembros: añade un invitado, abre «Opciones de…» y quítalo. Atrás vuelve a Gastos sin cerrar la app.
7. Con otro móvil en la misma lista, apunta un gasto: aparece en el otro sin tocar nada.

**Incremento 6, en el emulador `agora-movil`** (Android 14, 411 dp, APK 1.3.1), el 2026-12-25, con el
update publicado y el pie `v1.3.1 · 01a2aeac`.

`inspect:screen`, antes (el POCO, T-16.1) y después (el emulador). En oscuro, antes solo se midió al 100 %,
con las mismas cifras que en claro; después salen iguales en los tres tamaños.

| Pantalla y letra | Pulsables | Menos de 48 dp |
| --- | --- | --- |
| Bienvenida, 100 % | 2 → 2 | 2 → 0 |
| Crear, 100 % | 5 → 6 | 2 → 0 |
| Unirse, 100 % | 5 → 6 | 2 → 0 |
| Bienvenida, 115 % | 2 → 2 | 1 → 0 |
| Crear, 115 % | 5 → 6 | 1 → 0 |
| Unirse, 115 % | 5 → 6 | 1 → 0 |
| Bienvenida, 200 % | 2 → 2 | 0 → 0 |
| Crear, 200 % | 5 → 6 | 0 → 0 |
| Unirse, 200 % | 5 → 6 | 0 → 0 |

Las tres pantallas, en claro y oscuro y al 100, 115 y 200 %, son 18 medidas y ninguna marca nada: ni
separaciones de menos de 8 dp, ni repetidos, ni textos aplastados. Antes, al 200 %, el ejemplo del PIN
salía cortado. Capturas en `~/tools/capturas/2026-12/t166-{claro,oscuro}-{100,115,200}/`.

- **Maestro:** `pin-unirse`, `pin-cambiar`, `camino-feliz` y `cola-offline`, cada uno entero y en una sola
  ejecución, también los dos del PIN, que antes iban por tramos.
- **El código:** vacío o a medias dice «El código está incompleto»; la O avisa y no se escribe; pegar
  ` m4n a6xt ` deja `M4N-A6XT`. Uno caducado de verdad y uno que no existe dan cada uno su mensaje, con su
  código de error, y al editar el campo el error se va.
- **Sin red:** franja en las tres pantallas, «La lista no se ha creado» y «No te has unido a la lista», y el
  botón sigue activo. Al volver la red, Unirme funciona.
- **Servidor mudo:** «Entrando en la lista…» y, a los 12 s, que el servidor no responde. Repetir sin red
  dice que no se sabe si te has unido. Salir de Crear con atrás deja el aviso en la bienvenida.
- **Atrás:** cierra el teclado y después vuelve a la bienvenida, en Crear y en Unirse.
- **Letra al 200 % en oscuro:** el teclado no tapa el PIN, la `ActionBar` sube y los errores largos se leen
  enteros. La bienvenida, con 8 listas y sin red, se desplaza hasta la última.
- **TalkBack en Unirse:** recorre los campos en orden, cada uno con su ayuda, y al enviar vacío lee solo el
  error. El campo del código lee el ejemplo en vez de su nombre (apartado 6).
- **La app se cerró sola dos veces al arrancar** (SIGSEGV en el código nativo, con `gwp_asan` y
  `libhermesvm.so` en la traza). En 40 aperturas seguidas no volvió a pasar. Parece el detector de
  memoria de Android 14 contra Hermes en el emulador x86_64, pero no está probado, ni que en un móvil no pase.
- **No comprobado:** la app en inglés, TalkBack en Crear y en la bienvenida, la tarjeta de la
  bienvenida cuando fallan tus listas de antes, salir de Unirse mientras envía, lo propio de un
  fabricante y, de los rechazos de unirse, el nombre ya cogido y «demasiados intentos», que solo tienen test.

**Incremento 6, en el PC:** typecheck limpio, lint con 0 errores y 7 avisos, `test:coverage` con 105
suites y 760 tests y 92 % de líneas (al empezar, 103 y 713), `test:hooks` 217/217 y `expo export` sin
error. No se lanzaron `test:rls` ni `test:realtime`: no cambian `data/`, las RPC ni los canales.

**Cómo probar el incremento 6 a mano**, tras el `eas update` y con la app abierta dos veces:

1. El pie enseña `01a2aeac`.
2. En la bienvenida, los dos botones ocupan todo el ancho. «Tengo un código» abre Unirse sin teclado.
3. Pulsa «Unirme» sin rellenar: sale el error debajo del código, que es lo primero que falta.
4. Escribe una O en el código: no entra y se avisa. Pega el mensaje entero de una invitación: queda solo el
   código, con su guion.
5. Con el modo avión, rellena todo y pulsa «Unirme»: dice que no te has unido. Quítalo y pulsa otra vez:
   entras en la lista.
6. Atrás desde Crear y desde Unirse vuelve a la bienvenida sin cerrar la app.

**Incremento 7, en el emulador `agora-movil`** (Android 14, 411 dp, APK 1.3.1), el 2026-12-25. Update
publicado: grupo `c2e17a87-e9b2-41a8-9e01-7a20f863eba8`, pie `v1.3.1 · 01a2af14`.

- **Maestro, con el update publicado:** `camino-feliz` (83 s), `cola-offline` (63 s), `pin-unirse` (119 s) y
  `pin-cambiar` (191 s), cada uno entero y en una sola ejecución. `cola-offline` no perdió ninguna escritura.
- **`inspect:screen`:** once pantallas, en claro y oscuro y al 100 y 200 %, 44 medidas. Ningún pulsable por
  debajo de 48 dp, sin nombre, repetido o fuera, ni textos aplastados. Lo que queda son filas contiguas y un
  solape de 1 px por redondeo, explicados en [`estado-final.md`](../diseno/estado-final.md). Diez pantallas
  se midieron antes de publicar, con el bundle local del mismo código; la bienvenida, con el update.
- **TalkBack:** Lista, supermercado, Gastos, Nuevo gasto, Crear, Unirse y Bienvenida. Los campos vacíos leen
  su nombre y no el ejemplo.
- **Vistos con el código nuevo:** los diálogos apilados al 200 %, el selector con su `check` y el aviso «Sin
  conexión», que sale y se va en Unirse.
- **Sin explicar:** una vez, al abrir la Lista por enlace, apareció el diálogo de editar un artículo sin
  haberlo tocado. No se repitió ni cambió ningún dato.
- **No comprobado:** la app en inglés, TalkBack en Miembros, Tu PIN, Historial y Gasto, el orden de «Quién
  debe a quién» en pantalla (solo por test), la llegada de una push y lo propio de un fabricante.

**Incremento 7, en el PC:** typecheck limpio, lint con 0 errores y 7 avisos, `test:coverage` con 109 suites y
775 tests y 92 % de líneas (al empezar, 105 y 760), `test:hooks` 217/217, `npm ci --dry-run` y `expo export`
sin error. Contra el real, `test:rls` 113/113 y `test:realtime` 18/18.

**Cómo probar el incremento 7 a mano**, tras el `eas update` y con la app abierta dos veces:

1. El pie enseña `01a2af14`.
2. En Gastos, si debes dinero, tus deudas salen las primeras en «Quién debe a quién».
3. Con la letra del sistema al máximo, abre un artículo: los botones del diálogo van uno encima de otro.
4. En Unirse, con el modo avión, rellena todo y pulsa «Unirme»: sale el aviso de sin conexión. Quita el modo
   avión: el aviso se va solo.
5. Con TalkBack, toca el campo vacío del código: dice «Código de la lista», no el ejemplo.
6. En Miembros → Tu PIN, el botón para ver las cifras es el mismo que en Crear.

## 4. Cómo se usa el script

Con el emulador arrancado (o un móvil por USB) y la pantalla que se quiere medir delante, desde Git Bash:

```bash
npm run inspect:screen
npm run inspect:screen -- --label lista-claro-115 --out ~/tools/capturas/2026-11/claro-115
npm run inspect:screen -- --json
```

Sin argumentos imprime el resumen y las marcas. `--out` guarda `<label>.xml`, `.log`, `.png`,
`.json` y `.txt`. Para volver a medir un volcado guardado, sin móvil:

```bash
npm run inspect:screen -- --xml ~/tools/capturas/2026-11/claro-115/list.xml --log ~/tools/capturas/2026-11/claro-115/list.log --density 440 --font-scale 1.15
```

Para llegar a cada pantalla se usó el enlace profundo con la app en frío:

```bash
~/tools/platform-tools/adb.exe shell am force-stop com.alejandrohernandez.listacompra
~/tools/platform-tools/adb.exe shell am start -W -a android.intent.action.VIEW -d "listacompra://recipes" com.alejandrohernandez.listacompra
```

Con la app ya abierta, el enlace la dejó en «Conectando…» y la medida no valía. Las variantes se
ponen con `adb shell settings put system font_scale <n>` y `adb shell cmd uimode night yes|no`.

El script no ve el `hitSlop`: uiautomator da el rectángulo de la vista, no el área que acepta el
toque. `ItemRow` y `Checkbox` crecen 8 dp por cada lado con `hitSlop={8}` y el script los da por
más pequeños de lo que son. Al revés no falla: lo que marca por encima de 48 está bien.

## 5. Decisiones sobre la marcha

### El script marca a 48 dp y enseña aparte los de 44

Es la decisión 1 del prompt. P-02 dice 48 con 8 de separación, y el token `minTouchTarget` sigue en
44 hasta el T-16.3. Si el script marcase a 44, hoy saldría casi limpio y el T-16.3 lo pondría todo
en rojo de golpe. Marcando a 48 se ve la distancia real, y la columna de 44 dice cuántos están por
debajo incluso de lo que pide el código de hoy. Los dos umbrales están fijos en
`scripts/lib/screen-audit.ts`, no se leen de `tokens.js`: el script mide contra P-02, no contra el
token, y cuando el token suba a 48 la columna de 44 sobrará y se quitará.

### Una línea nueva fuera de la lista hace fallar el test

Decisión 2 del prompt. Un aviso no lo lee nadie, y `DESIGN.md` ya prohibía todo esto en texto.

### 21 entradas y 93 líneas, por encima del límite de 60

El prompt pedía parar si salían más de 60 líneas. Salieron 89 en 16 ficheros, casi la mitad en
`ShoppingModeScreen` y `MealPlannerScreen`, y Alejandro eligió escribir la lista con una entrada por
fichero y regla en vez de cambiar las reglas. La propuesta decía 22 entradas; al escribirla son 21.
Las 89 de la pregunta son 93 en la lista final, porque las expresiones regulares se afinaron
después de hacerla. Una entrada por fichero, sin separar por regla, dejaría cambiar un fallo por
otro sin que el test se enterase.

### El trinquete cuenta líneas, no casos

El test compara cuántas líneas distintas hay por fichero y regla. En un fichero con excepción se
puede quitar una línea mala y meter otra nueva sin que falle. Contar cada caso por su texto se
rompería con cualquier cambio de formato de Prettier, y para lo que es (que la deuda no crezca hasta
que el T-16 la vacíe) basta. Lo nuevo lo mira `revisor-interfaz`.

### `src/shared/ui` queda fuera del test

`Dialog.tsx` y `PickerDialog.tsx` ajustan el relleno de Paper con números, que es la forma de
hacerlo con Paper. El T-16.3 rehace `src/shared/ui`; si entonces quedan números, ese incremento
decide si la carpeta entra en el test.

### Fuera: la opacidad y el «posible corte»

`opacity-60` en `RecipeDetailScreen.tsx` no lo caza ninguna regla, porque `DESIGN.md` fija las
opacidades de pulsado y deshabilitado pero no prohíbe otras. Se deja para el `DESIGN.md` nuevo del
T-16.2.

El script tuvo un aviso de «posible corte»: estimaba el ancho de un texto por su número de
caracteres y el tamaño de letra deducido del alto del nodo. Con los volcados reales dio unas cuarenta
marcas a la letra al 100 % y las que se miraron eran falsas: Tailwind fija la altura de línea de
cada tamaño (`text-base` es 16 sobre 24, `text-lg` 18 sobre 28), así que el alto no dice el tamaño,
y un texto en dos líneas parecía uno largo en una. Tampoco podía acertar: uiautomator devuelve el
texto entero aunque en pantalla salga cortado con «…». Se quitó, con su test. Un corte se ve en la
captura.

### Los scripts con lógica se parten en `.mjs` y `lib/*.ts`

`ESTRUCTURA.md` decía que los scripts van en `.mjs`. El de inspección tiene lógica que merece tests,
y Jest no la cubre si vive en el `.mjs` que llama a `adb`. La parte pura va en
`scripts/lib/screen-audit.ts` y el `.mjs` la importa con `node --experimental-strip-types` (Node
24.22), igual que `catalog:ingest` importa `normalized-name.ts` del dominio del catálogo. La
diferencia es que esta lógica no es de ninguna feature y no pinta nada en `src/`. No hay dependencia
nueva. `ESTRUCTURA.md` lo recoge.

### La lista de prueba es «E2E PIN»

Decisión 4 del prompt. La dejó `pin-unirse` en la fase 15 y el POCO está dentro como Ana. Se sembró
con `node --env-file=.env` y la clave publicable, entrando como Eva (PIN 5678) por
`join_community`: 25 artículos en 10 pasillos, 12 con foto del catálogo, 4 comprados y uno de nombre
largo; tres recetas, una de título largo; cinco huecos del menú de la semana del 2 de noviembre;
cuatro gastos y una liquidación de Ana a Eva. El invitado no entró: `add_guest_member` exige admin
(`42501`) y Eva no lo es. El primer intento, el que falló ahí, dejó un usuario anónimo sin miembro;
lo limpia `npm run users -- --delete-orphans`, que lanza Alejandro.

### Recetas y Menú semanal salen de la app (incremento 2)

Al ver los bocetos, Alejandro dijo que el apartado de recetas sobraba y que quería la app simple por
ahora. Se le preguntó por el Menú, que sin recetas no tiene contenido (ADR-0022), y salió también.
Se esconden, no se borran: el T-16.3 quita las rutas `src/app/recipes/` y `src/app/meal-planner/` y
lo que enlace a ellas; las features, sus tests, sus tablas, sus RPC y las recetas guardadas se
quedan. Se descartó borrarlo todo porque deshacerlo costaría una migración y rehacer dos features,
y la decisión es «por ahora». RF-14 y RF-15 quedan fuera de la app hasta nueva orden.

Con eso el paquete pierde un incremento: el antiguo T-16.5, recetas y menú, desaparece y los
siguientes bajan un número (gastos y miembros es el 5, la entrada el 6 y el cierre el 7).

### Fuera las sugerencias del catálogo al añadir (2026-11-17, antes del incremento 3)

Alejandro pidió quitar los productos de Mercadona que salen debajo del campo al escribir: con
«agua» salen media docena de aguas de marca, y le molestan más de lo que ayudan. Quiere que se
añada lo que uno escribe. Va en [ADR-0030](../adr/ADR-0030-alta-de-articulos-sin-sugerencias-del-catalogo.md),
aceptado el 2026-11-17, como ADR-0028.

Se hace como con Recetas y Menú: el T-16.3 quita `CatalogSuggestions` de `AddItemBar` y nada más.
`features/catalog`, `search_catalog`, las tablas, la ingesta semanal y sus comprobaciones de
`test:rls` se quedan. La categoría no cambia, porque sale del nombre (`inferItemCategory`). Lo que
se pierde: un artículo nuevo ya no trae foto ni precio de referencia solo. Los que ya están
enlazados conservan su foto (ADR-0014).

Se metió en el T-16.3 y no en el T-16.4 para que el campo de añadir se diseñe ya sin nada debajo.
Cambiaron el prompt del T-16.3, el del T-16.4 («Ya decidido», casos límite y regla 6), `DESIGN.md`
(«Teclado») y los bocetos («Teclado abierto al añadir» y la segunda línea de las filas, que ya no
lleva precio).

### Dos pestañas abajo, no arriba ni sin pestañas (incremento 2)

Con dos destinos, Material recomienda pestañas arriba. Se le propusieron a Alejandro tres formas y
eligió la barra de abajo: está donde la busca quien no sabe usar apps y es la misma si vuelve un
tercer destino. Lo descartado y por qué está en ADR-0028.

Lo que se comprobó en `node_modules` antes de escribirlo: `expo-router` 57.0.25 trae
`unstable-native-tabs` sobre el `Tabs.Host` de `react-native-screens` 4.26.2, que ya está compilado
en el APK; `expo-symbols` 57.0.3 no declara código nativo para Android y dibuja los iconos con la
fuente de `@expo-google-fonts/material-symbols`. La medida en el POCO queda para el primer paso del
T-16.3, que si falla cambia a la barra en JS.

### Las fuentes, consultadas el 2026-11-03 (incremento 2)

Las de la navegación, en el apartado «Fuentes» de ADR-0028. Para el resto de `DESIGN.md`:

- Material 3, [Navigation bar](https://m3.material.io/components/navigation-bar/guidelines): alto
  de 80 dp e indicador del destino activo.
- Android, [Accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps):
  48 dp de área táctil y 8 dp de separación, la cifra de P-02.
- Material 3, [Top app bar](https://m3.material.io/components/top-app-bar/guidelines), para la
  cabecera con el título a dos líneas.
- Apps del mismo tipo, para ver dónde ponen el campo de añadir, el código de invitación y el
  reparto: [Bring!](https://www.getbring.com/en/home), [OurGroceries](https://www.ourgroceries.com/overview),
  [AnyList](https://www.anylist.com/features), Listonic en Google Play,
  [Splitwise](https://www.splitwise.com/) y [Tricount](https://www.tricount.com/). Solo se miró su
  disposición; no se copia nada de su aspecto.

Las acciones personalizadas de TalkBack (`accessibilityActions`) no se consultaron en esta sesión:
el T-16.4 comprueba su API en React Native 0.86 con context7 antes de usarlas.

### Lo que encontró `revisor-interfaz` en el diseño (incremento 2)

19 hallazgos sobre `DESIGN.md` y los bocetos. Todos se arreglaron en el mismo cambio salvo uno, que
pide una decisión:

- **Arreglados en los bocetos:** el texto de la lista vacía, la tarjeta «Ponte un PIN» debajo del
  campo de añadir, la marca `check` en el chip seleccionado, el desplegado de «Comprados», el icono
  de los gastos, el radio de los botones de icono, el texto de espera de Crear, «visto hace 6 días»,
  la línea de precios orientativos bajo las sugerencias, un miembro sin admin en Miembros y la cifra
  de contraste del fallo 23, que es 2,5:1 (2,54 con la fórmula de WCAG).
- **Arreglados en `DESIGN.md`:** la matriz de estados por pantalla, la franja en las dos pestañas,
  el código de invitación sin red, qué cuenta como un toque, que tocar la fila abre
  `EditItemDialog`, la regla de una acción principal (la única con relleno `primary`), trece iconos
  que faltaban en la tabla, cómo se ve lo seleccionado sin depender del color, las acciones de
  TalkBack, el scroll y el código de invitación al 200 %, los radios, el borde de una tarjeta que
  pide algo, el verbo de la carga, la atribución de Open Food Facts y la presencia sin red.
- **A una pregunta:** si cada artículo encolado lleva su marca en la fila, en P-05. Alejandro
  eligió la A tras el commit del incremento: la marca va en la segunda línea de la fila, la pinta
  el T-16.4 y está en `DESIGN.md`, apartado «Conexión».
- **A los prompts:** los estados que faltan por dibujar (cargando sin caché, error de carga, los
  diálogos al 200 %) los dibuja cada incremento antes de escribirlos, y espera OK. El T-16.4 dibuja
  además `EditItemDialog`.

### Herramientas, antes del incremento 3 (2026-12-24)

Alejandro pidió revisar lo que usan sus otros proyectos y buscar un simulador de móviles y tabletas.
No toca `src/` ni la base de datos.

- **Prompts en dos carpetas**, `pendientes/` (con `ORDEN.md`) y `lanzados/`, porque en una sola no
  se veía cuál tocaba. Las skills `qa-runner` y `cerrar-paquete` mueven el prompt al cerrar.
- **Hooks**: analizan la orden en vez de buscar texto, cubren también la terminal y hay uno nuevo
  para las dependencias. Detalle y límites en `METODO-DE-TRABAJO.md`, apartado 5.
- **`npm run usage`** mide lo que se puede sin contratar nada. El 2026-12-24: 26 de 500 MB de base,
  1,9 MB de fotos, 263 usuarios de 50.000 y 0 de 15 builds del mes. Se descartó un servicio de
  vigilancia: con estos números basta mirarlo de vez en cuando. No mide el tráfico, los mensajes de
  Realtime, los updates ni Sentry, y lo dice con el enlace a cada panel.
- **`npm run test-lists`** encontró 82 listas de prueba entre las 97 de la base real, casi todas de
  `test:rls` y `test:realtime`. Sin más, solo las enseña. Con
  `--delete <código>` borra las de la vista previa y ninguna otra: el código sale de sus ids. El orden
  es pagos, gastos, lista y fotos, porque el `on delete restrict` hacia `members` puede frenar el
  borrado directo y las fotos no caen en cascada. No es una transacción: si falla, se para ahí.
  Alejandro lo autorizó y se lanzó el mismo día: 81 listas y 5 fotos borradas, quedan 16. El primer
  intento se paró sin borrar nada por un `401 PGRST303` («JWT issued at future») pasajero de
  Supabase; ahora esa respuesta, y solo esa, se reintenta.
- **`qa-runner`** pide ver cada test nuevo en rojo, y `architecture-guard` mira la privacidad de
  logs, Sentry, notificaciones y URL (punto 11).
- **El emulador** funciona, con la licencia del SDK aceptada por Alejandro: `agora-movil` (411 dp de
  ancho) y `agora-tableta` (1280 × 800 dp), los dos con Android 14 y la 1.3.1. Arrancan en unos 40 s.
  - En el móvil se creó la lista `E2E Maestro` y se añadió «Pan», que llegó a la base real. Corría el
    update `01a1a227`.
  - Con la letra al 100 % y 411 dp, **la lista recién creada parece en blanco**: solo se ven los cinco
    botones. El título ocupa 18 px de ancho y 913 de alto, y el campo de añadir queda fuera de la
    pantalla hasta que se desplaza. Es el fallo de cabecera ya medido en el POCO y lo cierra el
    T-16.3. Con 800 dp de ancho se ve bien.
  - En la tableta en horizontal la app sale en vertical con bandas negras a los lados, por el
    `orientation: portrait` de `app.json`. Se abrió solo sin red, para no crear otro usuario.

### Incremento 3 (2026-12-24)

- **`NativeTabs` se queda** (decisión 1). Funciona en el APK 1.3.1 sin build. La barra mide unos
  105 dp con la letra al 100 % y 119 dp al 200 %, y las etiquetas no se cortan. No hizo falta el
  plan B, `Tabs` de expo-router. Se midió con un bundle local, sin publicar en ningún canal.
- **«Ir a comprar» en la última fila** (decisión 5). Al 200 %, con la franja y cinco artículos, con
  `ActionBar` se veía un artículo entero; en la última fila se ven dos y parte del tercero.
- **Notificaciones** (decisión 3): solo se aceptan `/list` y `/expenses`. Cualquier otra ruta lleva a
  la Lista de su `communityId`.
- **Cambiar de lista** (decisión 4): la `key` de la lista activa remonta el contenido de cada
  pestaña, con un test por pestaña. La reconciliación y el token de push viven en el `_layout`.
- **Del POCO al emulador**, por decisión de Alejandro. ADR-0028 habla del POCO y no se edita: donde
  dice POCO se lee emulador. Los prompts pendientes, las skills y las guías ya lo dicen.
- **Dos textos de la franja se apartan del diseño** por la regla 6. «No se llega al servidor. Lo que
  cambies ahora puede no llegar.» y «Los cambios de los demás no llegan solos. Tira hacia abajo para
  actualizar.» Los de antes prometían un envío que no siempre ocurre.
- **La carga lenta cuenta como servidor inalcanzable a los 12 s.** `postgrest-js` reintenta tres
  veces por dentro y el error tarda unos 45 s; esperar a él dejaba la franja callada.
- **De `revisor-interfaz`**, seis hallazgos arreglados: región viva que Android podía colapsar, color
  del indicador de carga, ancho táctil del selector, errores y espera de la tarjeta del código, y
  tirar para refrescar en Gastos, que no traía liquidaciones ni miembros. Los otros dos van en su
  prompt: el estado vacío sin red (T-16.4 y T-16.5) y el icono `shopping_cart` (T-16.4).

### Incremento 4 (2026-12-24)

Las seis primeras las aprobó Alejandro con el plan y sus dibujos:

- **Atrás en el supermercado** pregunta solo si se marcó algo en esa visita. El prompt decía «con
  artículos marcados», pero así también preguntaría por lo que compró otro ayer. El texto del diálogo
  no cambia (P-01).
- **Deshacer sigue en el Snackbar**, cinco segundos. Se descartó deslizar la fila: no se descubre
  solo y TalkBack no lo tiene.
- **«Ir a comprar» es la última fila**, y se esconde mientras se escribe. La barra fija dejaba ver un
  solo artículo al 200 %.
- **`EditItemDialog` no tiene Unidad.** `DESIGN.md` la pedía, pero el artículo no guarda ninguna
  unidad. En su sitio va el Pasillo, que sí existe.
- **La marca de pendiente sale de las mutaciones**, no de la caché. Un «pendiente» guardado en la
  caché habría que limpiarlo a mano y se queda colgado si la mutación falla.
- **Una parada de TalkBack por fila**, con Cambiar y Borrar como `accessibilityActions`.

Lo que salió después:

- **Sin emojis en los pasillos de estas dos pantallas**, aunque ADR-0024 los pida: `DESIGN.md` no
  admite emojis como iconos y TalkBack los lee. Aprobado con el plan. Es solo el aspecto: las
  categorías y su orden no cambian. Los emojis siguen en `ITEM_CATEGORIES`, pero ya no se pintan en
  ninguna parte (el PDF nunca los llevó).
- **Al añadir se escribe solo el nombre.** Cantidad, pasillo y foto se cambian tocando la fila. Iba en
  el plan aprobado, pero sin avisar de que contradice el punto 1 de ADR-0023. Esto y los emojis los
  recoge [ADR-0031](../adr/ADR-0031-alta-solo-con-nombre-y-pasillos-sin-emojis.md), aceptado el
  2026-12-25 y apuntado en la línea `Estado:` de los dos viejos.
- **El estado del canal de artículos** se publica en `items-channel-store.ts`. El canal lo abre la
  Lista y el supermercado necesita saber si está caído para pintar la franja; abrir otro repetiría el
  fallo de Gastos. Es client state, así que va en Zustand.
- **El indicador de tirar para refrescar** sale solo si alguien ha tirado (`usePullToRefresh`). Con
  `isFetching` a secas saltaba en cada refresco de Realtime.
- **Con un diálogo abierto, la lista de detrás se esconde de TalkBack**
  (`importantForAccessibility`). Sin eso el foco leía la lista antes que el diálogo.
- **`cola-offline` falló la primera vez** porque cerraba la app 0,1 s después del alta y la caché se
  escribe en disco como mucho una vez por segundo. El flujo pasa ahora por Gastos y vuelve antes de
  cerrar. Quien mate la app en ese segundo sigue pudiendo perder el alta; ya pasaba y no se toca aquí.
- **De `architecture-guard` y `revisor-interfaz`**, todo aplicado menos uno: el botón `+` se sigue
  llamando «Añadir» y no «Añadir a la lista», porque el campo ya se llama así y TalkBack leería dos
  controles seguidos con el mismo nombre. `DESIGN.md` lo dice ahora de esa forma.
- **`pr-review-toolkit:silent-failure-hunter` no se pasó**: no estaba disponible en la sesión. El prompt
  lo pedía porque se tocan estados de error.

### Incremento 5 (2026-12-25)

Las doce primeras las aprobó Alejandro con el plan y sus dibujos:

- **El importe** usa `decimal-pad` y admite coma o punto, con dos decimales. El `€` va fuera del texto
  editable. Se descartó escribir en céntimos con la coma automática: quien no lo espera teclea 10 y
  apunta diez céntimos.
- **El invitado** se distingue por su segunda línea, «Sin la app, solo en los gastos», no por el color.
- **Las deudas entre otros dos** se ven y se pueden saldar: «Dani», «debe 4,50 € a Eva».
- **Fuera de Gastos** «Quién ha puesto qué» y los movimientos recientes. El plan decía que
  repetían lo de Todos los gastos, y eso solo vale para los movimientos: el total por persona no tiene
  sustituto. Lo vio la revisión de documentación. Alejandro lo dejó fuera el mismo día (P-08), y RF-9 y
  RF-12 están ajustados.
- **Borrar una liquidación** pasa por un diálogo, porque no tiene pantalla de detalle.
- **Lo que apuntó otro no lleva botón**, con el motivo escrito. Un botón que siempre falla no ayuda.
- **Un fallo sin caché no enseña ninguna cifra**: un «Estás al día» calculado con datos a medias sería
  mentira.
- **Los miembros se guardan en disco.** Sin eso no se puede apuntar un gasto sin red tras cerrar la app.
- **La marca de pendiente** en la fila y en el detalle del gasto.
- **Sin red, los cambios de miembros no se lanzan** y se dice que no ha cambiado nada. Las mutaciones no
  se tocan: son del incremento 8 del T-15.
- **La presencia y el canal, por stores**, como el de artículos. Abrir otro canal repetiría el fallo de
  Gastos.
- **Agrupar por mes** vive en `presentation/`: es cómo se enseña, no una regla del dinero.

Lo que salió después:

- **El saldo avisa si cuenta con cambios sin enviar.** La línea no estaba en los bocetos. Sin ella el
  saldo da por hecho un gasto que el grupo todavía no tiene (regla 6). La pidió la revisión de interfaz.
- **Un reparto que deja a alguien en 0 céntimos no se guarda** y dice que quites a alguien. La base lo
  rechazaría y el gasto se perdería después, ya en la cola.
- **Si otro salda la deuda con el diálogo abierto**, no se apunta un segundo pago: avisa y se cierra.
- **Si un cambio de miembros se queda sin respuesta**, se vuelve a pedir la lista, porque pudo llegar.
- **Miembros tiene su texto sin red** en la franja. El general promete un envío que aquí no existe.
- **Los diálogos tienen tope de alto** (`useDialogMaxHeight`). Con 12 miembros y la letra al 200 %,
  «¿Quién pagó?» se metía debajo de la barra de estado. Vale para todos los diálogos.
- **De `architecture-guard` y `revisor-interfaz`**, todo lo del cambio quedó aplicado. Lo que ya estaba
  de antes va al apartado 6.
- **`pr-review-toolkit:silent-failure-hunter` no se pasó**: no estaba disponible en la sesión.
- **Dos tropiezos con el emulador.** Un `pm clear` sin copia previa borró la sesión anónima que tenía, y
  se siguió con una lista nueva. Y apagarlo sin `sync` dejó el fichero del update a 0 bytes. Lo segundo
  está ya en la guía de Maestro.

### Incremento 6 (2026-12-25)

Las doce primeras las aprobó Alejandro con el plan y sus nueve dibujos:

- **El código** se escribe en grupos de 3 y 4, y al teclear O, 0, I o 1 se avisa de que no existen. Se
  descartó convertir la O en 0: ninguno de los dos vale, así que se adivinaría mal.
- **Quien ya tiene listas** abre la activa, como hasta ahora (ADR-0025). Abrir el selector pedía un toque
  más cada vez.
- **Los nueve dibujos** que faltaban están en `docs/diseno/bocetos.html`, y la matriz de `DESIGN.md` ya
  no tiene casillas «Inc. T-16.6».
- **Crear sin respuesta** avisa de que la lista puede estar creada y vuelve a pedir tus listas.
  `create_community` no es idempotente: repetir a ciegas deja dos.
- **Unirse sin respuesta** dice que se repita con el mismo nombre y PIN. La RPC lo aguanta sin duplicar.
- **Sin red** hay una franja propia, el botón sigue activo y el error sale al pulsar.
- **Los errores de campo** van bajo su campo; los de red y servidor, encima del botón y no en un aviso
  que se va solo. El teclado se cierra al enviar.
- **«Demasiados intentos»** dice también que una persona admin puede restablecer el PIN.
- **«Mostrar las cifras»** está en Crear y en Unirse.
- **El fallo al buscar tus listas** no bloquea crear ni unirse.
- **Abrir una lista de antes** pasa por `useOpenCommunity`.
- **Atrás mientras se envía** sale sin cancelar. Cancelar en el móvil no deshace lo que ya llegó al
  servidor.

Lo que salió después:

- **El PIN equivocado cambia de texto.** `wrong_pin` sale también con un nombre sin PIN de otra persona,
  así que «Ese nombre ya tiene PIN y no es este» podía ser falso. Ahora dice que ese PIN no vale para entrar con ese
  nombre y qué hacer en cada caso.
- **Un código a medias** tiene su propio mensaje, sin decir que no existe.
- **Tras un fallo sin respuesta**, si se repite sin red la pantalla dice que no se sabe si salió. Decir
  «no se ha creado» podía ser mentira.
- **Los avisos duran según su longitud** en toda la app. El de crear sin respuesta no se leía en 5
  segundos. Los que llevan «Deshacer» siguen en 5, porque el borrado espera ese tiempo.
- **De `architecture-guard`** (2 hallazgos) y **`revisor-interfaz`** (11), todo aplicado.
- **La revisión de errores** la hizo un agente `general-purpose`: `silent-failure-hunter` seguía sin
  estar disponible. Dio 7 hallazgos, ninguno crítico; 6 aplicados y uno en el apartado 6.
- **`pin-unirse` fallaba en «Ana»**, porque el T-16.5 pinta «Ana (tú)». Era un texto, y se corrigió en el
  flujo.
- **Los flujos con varios `clearState` ya van enteros.** Un servidor local borra los datos y repone el
  update descargado cuando el flujo se lo pide; está en `docs/guias/e2e-con-maestro.md`.

### Incremento 7 (2026-12-25)

Las once primeras las aprobó Alejandro con el plan:

- **Qué es «pequeño»**: un fichero de código con su test y sus textos, sin cambiar el diseño. Lo demás, al
  ROADMAP.
- **Los cuatro flujos de Maestro**, enteros y con el servidor local que repone el update.
- **Un update antes de Maestro y dos commits**, el del código y el del cierre: los flujos tienen que correr
  sobre lo publicado.
- **P-09 se ordena al pintar**, en el hook. Descartado hacerlo en `domain/`: quién mira no cambia el cálculo.
- **El ejemplo de los campos** se arregla en `Input`, una vez para todos.
- **El aviso de sin conexión** se quita solo si es seguro que no salió nada.
- **`Dialog` decide el apilado.** Pedirlo en cada diálogo ya había dejado dos sin hacer.
- **Tu PIN** se iguala a Crear y Unirse.
- **El aviso que tapa «Tengo un código»** hasta 15 s va al ROADMAP: hay que decidir si la bienvenida se
  aparta o si el aviso cambia de sitio.
- **«El resto del grupo»** se queda en el diálogo de fin de compra. Es el texto que se eligió en P-01.
- **TalkBack en las pestañas con un diálogo abierto** sigue en el ROADMAP.

Lo que salió después:

- **Crear tenía el mismo fallo que Unirse** con el aviso de sin conexión, y se arregló a la vez.
- **`architecture-guard`** no encontró ninguna regla rota. **`revisor-interfaz`** dio cinco hallazgos, todos
  aplicados (los retoques de arriba). Avisó además de que el ejemplo podía cortarse con la letra grande: al
  200 % los cuatro ejemplos de las pantallas que se ven caben enteros.
- **`docs-drift-auditor`** sacó 16 desajustes, casi todos anteriores al incremento: ejemplos de `expo-stack`
  con el ternario de `OfflineError`, cifras viejas del README y estados caducados. Corregidos.
  **`revisor-documentacion`** dio ocho, aplicados.
- **`pr-review-toolkit:silent-failure-hunter` y `pr-test-analyzer` no se pasaron**: no estaban disponibles.

## 6. Deuda asumida

- En la tableta solo se ha visto el arranque sin red. La lista se vio cambiando el tamaño de pantalla
  del móvil virtual a 800 × 1280 dp, no en la tableta.
- La lista `E2E Maestro` (`c6586412`) sigue en la base real, con un miembro y un artículo.
- 227 usuarios anónimos huérfanos tras el borrado del 2026-12-24 (eran 87), hasta que se lance
  `npm run users -- --delete-orphans`. Alguno puede ser un móvil con la app y sin lista.
- El script no ve el `hitSlop` (apartado 4).
- El test de diseño cuenta líneas, no casos, y no mira `src/shared/ui` ni las opacidades.
- uiautomator da los rectángulos recortados a lo visible. Un botón que se sale por el borde mide lo
  que queda dentro y no sale «fuera de pantalla» (Guardar en editar receta al 200 %). Los desbordes
  se ven en la captura, no en el `.txt`.
- La letra al 200 % es la que acepta `font_scale` por `adb`. No se comparó con el máximo del
  deslizador de HyperOS, que puede ser otro.
- Del incremento 2: los estados de la matriz de `DESIGN.md` marcados «Inc.» no están dibujados. Cada
  incremento los dibuja antes de escribir su pantalla.
- Del incremento 2: las 7 entradas de recetas y menú se quedan para siempre en
  `design-rules-exceptions.json` mientras esas pantallas no vuelvan.
- Del incremento 3: `RecipeDetailScreen` conserva un `push('/list')`. Nadie monta esa pantalla; si
  vuelve, tiene que usar `useGoToTab`.
- Del incremento 3: cambiar de lista A → B → A muy deprisa puede dejar muerto el canal de Realtime.
  Es la deuda del incremento 7 del T-15.
- Del incremento 3: quedan en la base real las listas `E2E Segunda`, `E2E PIN` y `E2E PIN cambiar`,
  y las de `test:rls`. Se ven con `npm run test-lists`.
- Del incremento 4: **sin caché y con el servidor mudo, «Reintentar» tarda unos 170 s en salir**:
  `postgrest-js` hace cuatro intentos de 12 s y Query los repite tres veces. Ya pasaba; la franja lo
  avisa a los pocos segundos. El arreglo está en `src/shared/lib` y en los repositorios, y afecta a
  todas las pantallas. En el ROADMAP.
- Del incremento 4: con un `Dialog` abierto TalkBack pasa todavía por las dos pestañas, y el resto de
  pantallas con diálogo no esconden lo de detrás. Pide resolverlo una vez, en `Dialog` o en el
  layout. En el ROADMAP.
- Del incremento 4: con red, la marca de pendiente puede verse un momento al reenviar la cola tras
  reconectar. Es verdad mientras dura.
- Del incremento 4: «¡Compra completada!» sale también con cambios en la cola. El texto es de P-01 y no
  dice que se haya guardado.
- Del incremento 4: abrir el supermercado con un enlace directo, sin pasar por la Lista, enseña la
  franja de Realtime caído. Es cierto, porque nadie abrió el canal. Desde la Lista no pasa.
- Del incremento 4: quedan en la base real una lista `E2E T164`, tres `E2E Offline` y una
  `E2E Maestro`; las dos últimas son de la prueba con el update, el 2026-12-25.
  `npm run test-lists` no reconoce la primera, porque su nombre no está entre los de los flujos.
- Del incremento 5: abrir Todos los gastos, Nuevo gasto o Gasto con un enlace directo, sin pasar por
  Gastos, enseña la franja de Realtime caído. Es cierto, y ninguna notificación lleva ahí.
- Del incremento 5: sin caché y con el servidor rechazando la conexión, «Reintentar» tarda 57 s. Es la
  misma causa que los 170 s del incremento 4.
- Del incremento 5, de antes y para el incremento 8 del T-15: repetir el nombre de un invitado dice «No
  se pudo añadir al invitado. (23505)» en vez de que ya existe; rotar el código sin respuesta da un
  mensaje genérico, sin mirar antes si hay red; y sin caché, el error del código sale en gris y sin
  «Reintentar» propio.
- Del incremento 5: si no encuentra tu miembro entre los saldos, `use-expense-summary` da 0 €. No se ha
  visto que pase.
- Del incremento 5: a quien se le restablece el PIN, Miembros le pone «Sin la app, solo en los gastos»
  hasta que vuelve a entrar. Es falso, y sale de que `isGuest` es toda fila sin sesión. Lo arregla el
  incremento 12 del T-15 (P-06).
- Del incremento 5: el campo del importe mide unos 3 dp más vacío que con texto.
- Del incremento 5: queda en la base real la lista `E2E T165`, con 12 miembros entre invitados, Ana y
  Carla, y sus dos usuarios anónimos. `npm run test-lists` no la reconoce: solo mira los nombres de los flujos y de los
  scripts.
- Del incremento 6: si una pertenencia llega sin su lista, `members.selectMine` mete el nombre de la
  persona en el detalle del error (`supabase-community-repository.ts`), y con Sentry encendido saldría
  del móvil. Ya pasaba. Se arregla en una línea de `data/`, que aquí no se tocaba.
- Del incremento 6: el diálogo de fin de compra dice «El resto del grupo verá los cambios», y el
  vocabulario pide «lista». Se queda: es el texto de P-01.
- Del incremento 6: el aviso de crear sin respuesta tapa «Tengo un código» y el pie de la bienvenida
  mientras dura, hasta 15 s. En el ROADMAP.
- Del incremento 6: quedan en la base real dos listas `E2E PIN`, una `E2E PIN cambiar`, una `E2E Maestro` y
  una `E2E Offline`, y unos 20 usuarios anónimos, uno por cada vez que se borraron los datos de la app.
- Contraseña de la base expuesta, y ya no vale: el nombre de un `.txt` de `docs/` la llevaba desde el
  2026-11-02 (`d1b9994`), con el repo en público. Alejandro la cambió en Supabase el 2026-12-25 y el
  fichero sale del repo ese mismo día. Sigue en el historial, que no se reescribe: lo que queda ahí es
  una contraseña anulada. La nueva no se escribe en ningún fichero del repo.
- Del incremento 7: en Crear y Unirse, si la red va y vuelve en un instante, el aviso de sin conexión puede
  quedarse puesto hasta el siguiente intento. Se deduce del código: comprobar la red y enterarse de que
  volvió van por caminos distintos. No dice nada falso sobre el envío.
- Del incremento 7: las pantallas escondidas de recetas usan `TextInput` con `placeholder` propio
  (`RecipesScreen`, `EditRecipeScreen` e `IngredientInputRow`) y conservan el fallo de TalkBack. Si vuelven,
  pasan a `Input`.
- Del incremento 7: en Unirse, TalkBack ya no dice que el PIN son cuatro cifras. Lo decía el ejemplo, y la
  ayuda del campo no lo repite. En el ROADMAP.
- Del incremento 7: quedan en la base real una lista `E2E Maestro`, una `E2E Offline`, una `E2E PIN` y una
  `E2E PIN cambiar`, y dos `rls-test` y una `rt-test`: `test:rls` y `test:realtime` no borran todas las suyas.
  `E2E T165` tiene 12 artículos más. `npm run test-lists` las enseña y da la orden de borrado.
- Del incremento 7: varios diálogos de Miembros siguen pasando `stacked={largeText}`, que ya no hace falta.
