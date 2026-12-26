# Roadmap

El plan de trabajo desde la fase 15 en adelante. Lo anterior está contado en `docs/phases/` y no se
repite aquí. Un paquete T-NN es la fase NN: mismo número, mismo diario (`docs/phases/fase-NN.md`).
Dentro de un paquete se trabaja por incrementos, cada uno en su sesión. Razonado en
[ADR-0027](../adr/ADR-0027-metodo-de-trabajo-con-paquetes-y-hooks.md).

El hook `cargar-estado.mjs` imprime el bloque «Estado» al abrir cada sesión y tras cada `/compact`.
Por eso va el primero y se mantiene corto: lo que ya no está abierto sale de aquí y se queda en el
diario de su fase.

## Estado

**T-15 abierto desde el 2026-10-05 (varias listas a la vez, más el plan de arreglos de la
auditoría del 2026-10-11).** Incrementos 1 y 2 hechos: `main` es SDK 57 y versión 1.3.1
(`febae87`). **Incrementos 3 y 4 cerrados el 2026-11-02, con su paso en el Android**: las dos
migraciones están aplicadas con `db push` y comprobadas en el real, `db.types.ts` regenerado,
`test:rls` 102/102 y `test:realtime` 18/18 contra el real, Jest con 68 suites y 490 tests (72 y
510 tras el arreglo de Gastos, 74 y 530 tras el T-16.1, 81 y 597 tras el incremento 6),
`test:hooks` 103/103, lint con 0 errores y 9 avisos que ya estaban, typecheck limpio. Diario en
[`fase-15.md`](../phases/fase-15.md), apartados 12 y 13. Con la B, `test:rls` da 113/113
(apartado 15).

**El POCO F5 tiene la 1.3.1 desde el 2026-11-02** (build `08f58498`, pie `v1.3.1 · base`), y la
sesión lo probó sola por `adb` y Maestro hasta el 2026-12-24; desde entonces se prueba en el emulador
(`docs/guias/e2e-con-maestro.md`). El guion del PIN pasó
entero, salvo la aserción «Estás dentro como Ana», que tapa la cabecera: crear, unirse, volver con
el PIN sin crear un duplicado, PIN equivocado, atrás y sin red, que cumple la regla 6. HyperOS no
dejaba usar `launchApp` y el flujo fue en tramos. Salieron cinco hallazgos (`fase-15.md`, apartado
13), y dos son graves:

- **Gastos tumbaba la app en la 1.3.1**: canal `members:<id>` repetido en `subscribeMembers`.
  Arreglado el 2026-11-02 (`fase-15.md`, apartado 14): la lectura ya no abre canal y
  `<MembersRealtime />` lo abre una vez en la raíz. Visto en el POCO con el update
  `v1.3.1 · 01a19e5d`.
- **La cabecera de la lista aplastaba el título a 19 px** con la letra al 115 %, y con él el selector
  de listas. Arreglado en el T-16.3 con `AppHeader`, visto en el emulador hasta el 200 %. Alejandro pidió rediseñar todas las pantallas y lo decidió en
  [P-04](PREGUNTAS.md#p-04--alcance-y-orden-del-rediseño): paquete T-16, con su ficha abajo.

**La lista perdida del POCO no la borró la 1.3.1**, que lee lo mismo que guardaba la 1.2.0. El
móvil ya había perdido su sesión anónima antes del update, y la 1.3.1 lo mandó a la bienvenida al
reconciliar (ADR-0025). Por qué se cayó esa sesión no está probado. El aviso en Sentry y el «volver a
esa lista» los hizo el incremento 5a (`fase-15.md`, apartado 16).

**Lo que queda de Realtime para el incremento 7**: `useRecipes` y `useMealPlanWeek` abren su canal
dentro de la lectura, como hacía `useCommunityMembers`, y Recetas → Menú puede repetir el fallo de
Gastos (desde el T-16.3 nadie monta esas pantallas, ADR-0028, pero el código sigue ahí); reabrir
un topic mientras el anterior está en `leaving` deja el canal muerto sin aviso; y
`isMutating()` cuenta la cola offline en pausa y reprograma el refresco cada 300 ms. Los tres los
cierra un registro de canales con recuento de referencias en `src/shared/lib/`.

**Método de trabajo montado el 2026-10-31**: seis hooks (siete desde el 2026-12-24, con `test:hooks` 217/217) en `.claude/hooks/`, siete skills nuevas,
tres agentes nuevos, los tests de la regla 6 y de las reglas del repositorio, y este ROADMAP.
Detalle en [`METODO-DE-TRABAJO.md`](../tecnica/METODO-DE-TRABAJO.md) y en el apartado 11 de
`fase-15.md`. [ADR-0027](../adr/ADR-0027-metodo-de-trabajo-con-paquetes-y-hooks.md) aceptado el
2026-11-02 (P-03).

Orden de las próximas sesiones (P-04, respuesta A con A1), una por prompt. Los hechos están en
`prompts/lanzados/` y los que quedan en `prompts/pendientes/`:

1. El arreglo de Gastos (canal de miembros repetido) y averiguar la lista perdida:
   [`T-15-gastos.md`](prompts/lanzados/T-15-gastos.md). Hecho y visto en el POCO el 2026-11-02.
2. T-16.1, herramientas para medir y foto de partida: [`T-16-1-herramientas.md`](prompts/lanzados/T-16-1-herramientas.md).
   Hecho el 2026-11-03: `npm run inspect:screen`, el test de diseño con su lista de excepciones
   (21 entradas, 93 líneas) y la foto de las 15 pantallas en
   [`diseno/estado-de-partida.md`](../diseno/estado-de-partida.md). Diario en
   [`fase-16.md`](../phases/fase-16.md).
3. T-16.2, el diseño sin código: [`T-16-2-diseno.md`](prompts/lanzados/T-16-2-diseno.md). Hecho el
   2026-11-03: `DESIGN.md` reescrito, [ADR-0028](../adr/ADR-0028-navegacion-por-pestanas.md)
   propuesto (dos pestañas, Lista y Gastos, por update a la 1.3.1 sin build) y los bocetos en
   [`diseno/bocetos.html`](../diseno/bocetos.html). Alejandro sacó Recetas y Menú semanal de la
   app: se esconden en el T-16.3, sin borrar código ni datos, y el T-16 pasa a siete incrementos.
   [P-05](PREGUNTAS.md#p-05--marca-de-pendiente-de-enviar-en-cada-fila) respondida: cada artículo
   con un cambio en la cola lleva su marca en la fila, y la pintó el T-16.4.
4. Incremento 6 del T-15, la pantalla del PIN con el diseño nuevo y la migración B:
   [`T-15.md`](prompts/lanzados/T-15.md). El código se hizo el 2026-11-03: la pantalla del PIN y los mensajes
   de unirse están en el POCO con el update `01a1a227`. La B
   (`20261103120000_unclaimable_rows_and_exposed_pins.sql`), revisada dos veces por
   `migration-reviewer`, esperó a que Alejandro la aplicara: entró en el ensayo y en el real el
   2026-11-17, con `test:rls` 111/111 y `test:realtime` 18/18 en los dos, y 113/113 tras la
   revisión de tests del mismo día. Se aparta de ADR-0026 en tres puntos, recogidos en
   [ADR-0029](../adr/ADR-0029-pin-temporal-expuesto-y-migracion-b-acotada.md), aceptado el 2026-11-17. Diario en
   [`fase-15.md`](../phases/fase-15.md), apartado 15.
5. T-16.3, las pestañas: [`T-16-3-navegacion.md`](prompts/lanzados/T-16-3-navegacion.md). Hecho el
   2026-12-24, publicado y visto en el emulador (pie `v1.3.1 · 01a2a9c0`). Dos pestañas, `AppHeader`, `StatusStrip`, el código de invitación en Miembros, y fuera las
   pantallas de Recetas y Menú y las sugerencias del catálogo. Sin build: `NativeTabs` corre en el
   APK 1.3.1. Jest con 90 suites y 654 tests, `test:rls` 113/113, y la lista de excepciones de
   diseño baja a 18 entradas y 89 líneas. Diario en [`fase-16.md`](../phases/fase-16.md).
6. T-16.4, la lista y el modo supermercado:
   [`T-16-4-lista-y-supermercado.md`](prompts/lanzados/T-16-4-lista-y-supermercado.md). Hecho el
   2026-12-24, publicado y visto en el emulador el 2026-12-25 (pie `v1.3.1 · 01a2ace1`), con
   `camino-feliz` y `cola-offline` enteros. Sin build. Jest con 94 suites y 684 tests, y la
   lista de excepciones de diseño baja a 13 entradas y 29 líneas. Diario en
   [`fase-16.md`](../phases/fase-16.md).
7. T-16.5, gastos y miembros:
   [`T-16-5-gastos-y-miembros.md`](prompts/lanzados/T-16-5-gastos-y-miembros.md). Hecho,
   publicado y visto en el emulador el 2026-12-25 (pie `v1.3.1 · 01a2ad58`). Sin build. Jest con 103
   suites y 713 tests, `test:rls` 113/113, `test:realtime` 18/18, y la
   lista de excepciones de diseño baja a 7 entradas, solo de recetas y menú. Diario en
   [`fase-16.md`](../phases/fase-16.md).
8. T-16.6, la bienvenida, crear una lista y unirse:
   [`T-16-6-entrada.md`](prompts/lanzados/T-16-6-entrada.md). Hecho, publicado y visto en el
   emulador el 2026-12-25 (pie `v1.3.1 · 01a2aeac`), con los cuatro flujos de Maestro enteros. Sin
   build. Jest con 105 suites y 760 tests, y la lista de excepciones de diseño sigue en 7 entradas.
   Diario en [`fase-16.md`](../phases/fase-16.md).
9. T-16.7, el cierre: [`T-16-7-cierre.md`](prompts/lanzados/T-16-7-cierre.md). **T-16 terminado el
   2026-12-25**, publicado y visto en el emulador (pie `v1.3.1 · 01a2af14`), con los cuatro flujos de
   Maestro enteros. Las 11 pantallas que se ven no tienen pulsables por debajo de 48 dp ni textos
   aplastados, tampoco al 200 % ([`diseno/estado-final.md`](../diseno/estado-final.md)). Jest con 109
   suites y 775 tests, 92 % de líneas, `test:hooks` 217/217, `test:rls` 113/113, `test:realtime` 18/18,
   lint con 0 errores y 7 avisos, y la lista de excepciones de diseño en 7 entradas, solo de recetas y
   menú. Sin build. Lo que no se vio está en `fase-16.md`, apartado 3.
10. Incremento 5a del T-15, los updates por aire, la cola offline y la sesión perdida:
   [`T-15-5-updates-y-version.md`](prompts/lanzados/T-15-5-updates-y-version.md). Hecho, publicado y visto
   en el emulador el 2026-12-26 (pie `v1.3.1 · 01a2b219`). El incremento 5 se partió: la versión mínima
   va en la 5b. Sin build. Jest con 118 suites y 827 tests, 92 % de líneas, `test:rls` 113/113.
   [ADR-0033](../adr/ADR-0033-cola-offline-en-su-propia-clave.md) aceptado el mismo día. Diario en
   [`fase-15.md`](../phases/fase-15.md), apartado 16.
11. Incrementos 5b, 7, 8, 12, 9, 10 y 11 del T-15, en el orden de `ORDEN.md` (el 12 sale de
   [P-06](PREGUNTAS.md#p-06--restablecer-otra-vez-un-pin-temporal-que-se-perdió)), sin lo que
   absorbieron el arreglo de Gastos y el T-16 (ficha del T-16, «Absorbe»).
- El guion de la fase 15 en el emulador (`fase-15.md`, apartado 4). El selector ya se vio en el POCO
  y el cambio de lista en el emulador, con el T-16.3; falta el resto del guion.

**Siguiente: incremento 5b del T-15, la versión mínima y el `runtimeVersion` por fingerprint**, con su
prompt en [`prompts/pendientes/T-15-5b-version-minima.md`](prompts/pendientes/T-15-5b-version-minima.md).
Lleva migración.
Las pruebas se hacen en el emulador `agora-movil`, no en el POCO, desde el 2026-12-24.
ADR-0028, ADR-0029 y ADR-0030 aceptados el 2026-11-17, ADR-0031 el 2026-12-25 y ADR-0033 el 2026-12-26. El incremento 6 del T-15 queda cerrado: el tramo c5
y el cambio de PIN desde la tarjeta pasaron en el POCO con la B aplicada (`fase-15.md`, «c5 con la
B aplicada»), salvo cerrar la app y volver a abrirla, que no se comprobó. `ScreenHeader` y
`ActionBar` ya están en `src/shared/ui` desde el incremento 6.

## Lo que se arrastra de fases anteriores

No bloquea el paquete en curso, pero no se puede perder de vista. Cuando algo se resuelve, se borra
de aquí y se apunta en el diario de la fase que lo cerró.

- **El inglés no se ha visto nunca en un móvil** (fase 5, incremento 3). Si la detección de idioma
  falla, la app cae en español, así que el riesgo está acotado.
- **`scope: { id: 'expenses' }`** solo es correcto mientras un gasto no cuelgue de un artículo creado
  sin conexión (fase 6, B.9).
- **Las fases 7 a 14 no tienen prueba en dispositivo registrada**, aunque sus diarios digan
  «completada».
- **Falta `EXPO_PUBLIC_SENTRY_DSN` en el entorno `preview` de EAS.** Sin ella ningún APK manda
  fallos. Cómo se añade: `docs/guias/despliegue.md`, apartado 2.
- **Los APK de EAS caducan.** El 1.3.0 y el 1.3.1 (`5f8bd1c3`) daban `NoSuchKey` el 2026-11-02.
  Cada APK se descarga al terminar su build y se guarda en `~/tools/apk/`; para repartirlo, un sitio
  estable (lo decide el incremento 5b).
- **Cuándo se puede cerrar el aviso del PIN lo decide el hook** (`use-pin-reminder.ts`, que mira
  «cerrado» y que estén cargados el estado y los miembros), no `pinReminderFor`, y no tiene test. Si
  se invierte, la única admin podría cerrar «Ponte un PIN». Va al incremento 7, que ya toca esos
  hooks: pasar `dismissed` al dominio y probarlo allí (fase 15, apartado 15, revisión de tests).
- **Que los fallos contra una fila sin PIN cuenten contra la sesión y no contra el miembro**
  (ADR-0029, punto 3) no lo comprueba `test:rls`. Hacerlo pide forzar cinco fallos y otra sesión;
  se aparcó por coste frente a riesgo.
- **`use-remove-member.ts` invalida el código de invitación sin test.** Es una línea; entra con el
  primer test que se escriba para ese hook.
- **Sin caché y con el servidor mudo, «Reintentar» tarda unos 170 s en salir**: `postgrest-js` hace
  cuatro intentos de 12 s y Query los repite tres veces (fase 16, incremento 4). Mientras, la franja
  dice que no se llega al servidor. Se arregla en `src/shared/lib` y vale para todas las pantallas.
- **Con un `Dialog` abierto, TalkBack pasa por lo que hay detrás.** La Lista y el modo supermercado
  esconden su contenido, y desde el T-16.5 también las de gastos y Miembros, pero no las dos pestañas
  (fase 16, incrementos 4 y 5). Pide un arreglo único en `Dialog` o en el layout.
- **El aviso de crear una lista sin respuesta tapa «Tengo un código»** en la bienvenida mientras dura,
  hasta 15 s (fase 16, incremento 6). Hay que decidir si la bienvenida se aparta o el aviso cambia de
  sitio.
- **TalkBack no dice que el PIN son cuatro cifras en Unirse.** Lo decía el ejemplo del campo, que desde el
  T-16.7 ya no se lee, y la ayuda no lo repite. Se arregla con el texto de la ayuda; va con el incremento 8.
- **El diálogo de editar un artículo se abrió solo una vez** al entrar en la Lista por enlace, en el
  emulador (T-16.7). No se repitió ni cambió datos, y no se sabe por qué.
- **`pr-review-toolkit:silent-failure-hunter` no se ha pasado sobre los incrementos 4 a 7 del T-16**,
  que tocan estados de error: no estaba disponible en esas sesiones. En el T-16.7 tampoco lo estaba
  `pr-test-analyzer`. En el T-16.6 hizo esa revisión un
  agente `general-purpose`.
- **Si se pierde la sesión anónima, los cambios en cola se gastan con la nueva.** `_layout.tsx` reanuda la
  cola al restaurar la caché, sin mirar si la sesión es la misma. Un alta la rechaza la RLS; un cambio o
  un borrado afecta a cero filas, no da error y sale de la cola. Leído en el código, no probado contra la
  base. Se arregla reanudando solo con la sesión de siempre y otra vez al volver a la lista. Va con el
  incremento 8, que toca las mutaciones (fase 15, apartado 16).
- **TypeScript 6** sigue excluido de `expo doctor` a propósito (fase 15, apartado 6).
- **La atribución de Open Food Facts** es obligatoria si el catálogo llega a traer datos suyos
  (`docs/guias/fuentes-de-datos-del-catalogo.md`).

## Carriles

Agrupan lo que toca las mismas carpetas, para saber qué se mueve al abrir un incremento. No sirven
para trabajar en paralelo.

| Carril     | Carpetas                                          | Incrementos del T-15 |
| ---------- | ------------------------------------------------- | -------------------- |
| Base       | `supabase/migrations/`, `scripts/rls-*`           | 3, 4, 6 (migración B) |
| Identidad  | `src/features/community/`, `src/app/join.tsx`     | 6                    |
| Entrega    | `app.json`, `eas.json`, `src/shared/lib/updates*` | 2, 5, 11             |
| Cliente    | `src/features/*/presentation/`, `src/shared/`     | 7, 8                 |
| Calidad    | `__tests__/`, `jest.config.js`, `docs/`           | 9, 10                |

## Mapa de dependencias

```text
1 ─► 2
1 ─► 3+4 ─► 6 (migración B) ─► 5 ─► 7 ─┐
                                   8 ─┴─► 9 ─► 10 ─► 11
```

## Orden de trabajo

El de la tabla del apartado 7 de [`auditoria-2026-10-11.md`](../auditoria-2026-10-11.md#7-plan-de-arreglos).
Lo que cierra un agujero de seguridad va antes que lo que mejora la entrega, y la cobertura va
detrás de los dos incrementos que cambian código.

## Tabla de paquetes

| Paquete | Nombre                                    | Estado                     | Diario                                     |
| ------- | ----------------------------------------- | -------------------------- | ------------------------------------------ |
| T-0…T-14 | MVP y fases post-MVP                     | Cerradas                   | [`docs/phases/`](../phases/)               |
| T-15    | Varias listas y plan de arreglos          | Abierto, quedan el 5 y del 7 al 12 | [`fase-15.md`](../phases/fase-15.md)      |
| T-16    | Rediseño de las pantallas                 | Terminado el 2026-12-25 | [`fase-16.md`](../phases/fase-16.md) |

## Fichas

### T-15 · Varias listas a la vez y plan de arreglos

**Qué resuelve.** Cambiar de lista sin volver a entrar con código, y los once arreglos que encontró
la auditoría del 2026-10-11: el PIN legible por toda la lista, las versiones que no llegan a los
móviles y lo que cuelga de ahí.
**Entra:** el selector de listas ya hecho (incrementos de la fase), las dos migraciones escritas y el
`.env` del ordenador que aplica.
**Sale:** las dos migraciones aplicadas, la migración B, la pantalla del PIN, updates por aire con
aviso de versión, los arreglos de Realtime, mutaciones, i18n y accesibilidad, la cobertura y la
build de Play Store en prueba interna.
**Manda:** [ADR-0025](../adr/ADR-0025-varias-listas-por-usuario-y-lista-activa.md),
[ADR-0026](../adr/ADR-0026-pin-fuera-de-members-y-recuperacion-de-identidad.md) y el apartado 7 de la
auditoría.
**Terminado cuando:** `npm run test:rls` da 113/113 contra el proyecto real; `npm test` en verde con
la cobertura de `jest.config.js`; el guion del apartado 4 de `fase-15.md` recorrido en un Android
real con la versión que diga el pie de la lista; los once incrementos con su estado en
`fase-15.md`.
**Cuidado con:** entre la migración A y la B la suplantación sigue abierta. `join_community` solo
puede devolver sus seis estados actuales, porque los APK instalados tratan cualquier otro como error.
Nada se publica contra la runtime 1.2.0.

### T-16 · Rediseño de las pantallas

**Qué resuelve.** Que la app se pueda usar en un Android real con la letra del sistema grande: el
2026-11-02, en el POCO con la letra al 115 %, la cabecera de la lista dejó el título en 19 px, el
código de invitación quedó a dos deslizamientos y nada de eso lo vio ningún test. Navegación nueva,
cabecera nueva y las pantallas que se ven rehechas según un `DESIGN.md` reescrito. Recetas y Menú
semanal salen de la app en el T-16.3 (ADR-0028): de 15 pantallas quedan 10, y 11 con Tu PIN. En
el mismo incremento el campo de añadir deja de sugerir productos del catálogo (ADR-0030).
**Entra:** la 1.3.1 en el POCO con el arreglo de Gastos por aire, el `DESIGN.md` de hoy, los tokens
de `src/theme/tokens.js` y la prueba por `adb` y Maestro.
**Sale:** un script que mide una pantalla desde su árbol de `uiautomator` y un test que caza los
estilos fuera de los tokens (incremento 1); `DESIGN.md` nuevo, ADR-0028 de navegación y bocetos
(2); navegación, cabecera, Recetas y Menú escondidos y fuera las sugerencias del catálogo (3); lista y modo supermercado (4); gastos y
miembros (5); bienvenida, crear y unirse (6); cierre con TalkBack, letra al máximo, modo oscuro y
los cuatro flujos de Maestro al día (7).
**Absorbe del T-15:** del incremento 7 de la auditoría, los puntos 1 a 3 y los respaldos del canal
de miembros del 7 (los hace el arreglo de Gastos) y los puntos 4, 5 y 6 (hechos en el T-16.3); del
incremento 8, el bloque 3 de accesibilidad y diseño (lo de artículos y modo supermercado, hecho en
el T-16.4; lo de miembros, en el T-16.5) y, en miembros, los mensajes
concatenados del bloque 2 (hechos en el T-16.5). El fallo 23, blanco sobre el primario en oscuro, va al T-16.3
por `src/shared/ui`; el aviso de unos 12 s sin red (hallazgo 5 de `fase-15.md`) está diseñado en la
`StatusStrip` y se pinta en el T-16.3, sin tocar el timeout. Los bloques 1 y 2 del incremento 8 y
el resto del 7 se quedan en el T-15.
**Manda:** `DESIGN.md`, [ADR-0028](../adr/ADR-0028-navegacion-por-pestanas.md),
[ADR-0030](../adr/ADR-0030-alta-de-articulos-sin-sugerencias-del-catalogo.md),
[ADR-0004](../adr/ADR-0004-libreria-de-ui.md) y [ADR-0025](../adr/ADR-0025-varias-listas-por-usuario-y-lista-activa.md).
**Terminado cuando:** las cinco condiciones de «Cómo se cierra un paquete»; la lista de excepciones
del test de diseño sin nada de las pantallas que se ven (quedan las 7 entradas de recetas y menú);
el script de inspección sin marcas en las 11 pantallas que se ven con la letra al máximo, o cada
una explicada; `pin-unirse`, `camino-feliz` y `cola-offline` pasan en el emulador.
**Cuidado con:** ADR-0028 da por hecho que la barra nativa llega a la 1.3.1 por update, porque
todo su código nativo ya está en el APK. El T-16.3 lo midió en el emulador con el APK 1.3.1: funciona
sin build y «Gastos» no se corta al 200 %, así que la barra nativa se queda. `NativeTabs` es API
inestable en el SDK 57 y cambia de ruta en el 58. P-02 está respondida: 48 dp con 8 dp de
separación, y el token `minTouchTarget` vale 48 desde el T-16.3.

## Cómo se cierra un paquete

Cinco cosas, y las cinco. Las recorre la skill `cerrar-paquete`.

1. Tests en verde: `npm test`, `npm run test:coverage`, `npm run test:hooks`, y `npm run test:rls` y
   `npm run test:realtime` si el paquete tocó la base o Realtime. Sin `.skip` y sin bajar umbrales.
2. `npm run lint` y `npm run typecheck` limpios, sin avisos silenciados nuevos.
3. La documentación actualizada en el mismo cambio, con la tabla de la skill `documentar-cambio`.
4. `db.types.ts` regenerado si cambió el esquema, y `npx expo export --platform android` sin errores.
5. El árbol listo y avisado: `git status`, qué entra, qué no y el mensaje de commit.

Y además, el guion en el emulador (regla de la plataforma en `CLAUDE.md`) y la entrada del
diario de la fase.

## Qué bloquea el proyecto ahora mismo

Nada que deje datos abiertos. La migración B se aplicó el 2026-11-17 y una fila sin PIN ya solo la
reclama su dueño. Queda lo que ADR-0029 acepta: un PIN expuesto en una fila sin sesión vale hasta
que su dueño lo cambie.
