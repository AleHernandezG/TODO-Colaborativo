# Fase 15: Varias listas a la vez

- **Fecha:** 2026-10-05 (abierta) · 2026-10-09 (versión 1.3.1) · 2026-10-11 (fusión en `main`)
- **Estado:** Código, pruebas automáticas y build completados. Falta verlo en el Android real.
- **Commit:** En la rama `feat/expo-sdk-57`: `4f08737`, `77255bd`, `1fc0dab`, `fb0dab5`, `a364876`.
  Fusión en `main`: `febae87` (2026-10-12), subido a GitHub.
- **Decisión de fondo:** [ADR-0025](../adr/ADR-0025-varias-listas-por-usuario-y-lista-activa.md)

---

## 1. Qué problema resuelve

Para pasar de una lista a otra había que salir, volver a la portada y entrar de nuevo con código,
nombre y PIN. Ahora el título de la lista es un selector: se toca, se elige otra y la pantalla
cambia. Desde ese mismo diálogo se crea una lista nueva o se entra en otra con un código sin
abandonar la actual.

No hay migración. Todo lo que hacía falta en el servidor ya existía.

## 2. Qué se hizo, por incrementos

### Incremento 1: datos

- `community/domain/my-memberships.ts`: `sortMemberships`, `withMembership`, `findMembership` y
  `checkActiveMembership`. Funciones puras, con sus tests.
- `CommunityRepository.listMine()` en el puerto y en el adaptador de Supabase. Empieza por
  `assertOnline()`, envuelve el error con `serverError('members.selectMine', ...)` y lanza si una
  fila llega sin su comunidad.
- `scripts/rls-isolation-test.mjs`: cinco comprobaciones nuevas sobre la consulta exacta que hace
  el adaptador.

### Incremento 2: selector

- `shared/ui/PickerDialog.tsx`: diálogo de Paper con zona con scroll y un botón de cerrar. Es
  presentacional y no sabe nada de listas.
- `community/presentation/components/`: `MembershipList` (grupo de radio), `CommunitySwitcher`
  (el título que abre el diálogo) y `MyListsShortcut` (mis listas en la portada).
- `community/presentation/hooks/`: `use-my-communities`, `use-enter-community`,
  `use-open-community` y `use-active-membership-sync`.
- `use-create-community` y `use-join-community` entran en la lista con `useEnterCommunity`, que
  la añade a la caché de mis listas antes de dejarla activa.
- `ItemsScreen`: el título pasa a ser el selector, la vista se monta con `key={community.id}` y
  desaparece el botón "Salir de esta lista" junto con sus dos claves de i18n.
- Portada (`src/app/index.tsx`): si la sesión ya pertenece a alguna lista, se ofrecen encima de
  los botones de crear y unirse.
- Espacio de nombres `lists` en `es.json` y `en.json`.

### Incremento 3: notificaciones

- `usePushNotifications(communityIds, onOpenCommunity)` registra el token en todas mis listas con
  `Promise.allSettled`, para que el fallo en una no deje sin registrar las demás.
- `notifyCommunity` añade `communityId` a los datos del push.
- Al tocar una notificación con `communityId`, se abre esa lista y después se navega. Si no
  pertenezco a ella, no se navega.

## 3. Verificación

| Comprobación                          | Resultado                                  |
| ------------------------------------- | ------------------------------------------ |
| `npm run typecheck`                   | Limpio                                     |
| `npm run lint`                        | 0 errores (9 avisos que ya estaban)        |
| `npm test`                            | 66 suites, 483 tests en verde              |
| `npm run test:rls`                    | 70/70 contra el proyecto remoto, en la rama. Sin repetir tras la fusión (apartado 7) |
| `npm run test:realtime`               | No ejecutado en esta fase. El script tiene 18 comprobaciones |
| `npx expo export --platform android`  | Bundle generado                            |
| Android real                          | Pendiente                                  |

Pruebas nuevas: dominio de mis listas, `listMine` en el adaptador, los tres hooks de presentación
con un `QueryClient` de verdad, `CommunitySwitcher`, `MyListsShortcut`, el registro del token en
varias listas y el toque sobre una notificación.

## 4. Cómo probarlo a mano

Con un Android y, para los pasos 6 y 7, un segundo móvil.

1. Abre la app con una lista ya creada. El título lleva un `▾`. Tócalo: sale "Tus listas" con esa
   lista marcada como "Abierta" y el texto "Por ahora solo estás en esta lista".
2. Pulsa "Crear otra lista", rellena y guarda. Vuelves a la pantalla de lista ya dentro de la
   nueva. El botón atrás del sistema no debe devolverte al formulario.
3. Abre el selector y toca la primera. Cambian el título, los artículos y el código de invitación
   del pie. Con TalkBack se anuncia "Ahora estás en…".
4. En el selector, pulsa "Unirme con un código" y cancela con el botón atrás de Android. Tienes
   que volver a la lista en la que estabas.
5. Cierra la app del todo y ábrela: arranca en la última lista que tenías abierta.
6. Desde el segundo móvil, siendo admin, quita al primero de la lista que tiene abierta. Al volver
   a primer plano, el primero pasa solo a su otra lista con el aviso "Ya no estás en…".
7. Con el primer móvil en la lista A, añade un artículo en la lista B desde el segundo. Llega la
   notificación; al tocarla, la app abre la lista B.
8. Modo avión: el selector sigue enseñando las listas guardadas y deja cambiar entre ellas.

## 5. Decisiones sobre la marcha

### El store no se redujo a `activeCommunityId`

El plan inicial era dejar en Zustand solo el id y sacar el resto de la query. Se mantuvo la forma
actual (`membership`, `setMembership`, `leave`). Motivo: el valor persistido no cambia, así que
las instalaciones existentes y un rollback por aire siguen funcionando, que era la condición del
usuario; y la app conoce su lista sin red justo después de un update, cuando la caché de queries
se ha tirado. El coste es que nombre y código viven en dos sitios, y lo paga
`useActiveMembershipSync`. Desarrollado en ADR-0025.

### `leave` se queda en el store aunque ya no haya botón

Lo usa la reconciliación cuando el servidor dice que no me queda ninguna lista.

### El selector es un diálogo, no una hoja inferior

Paper solo entra en este repo para `Snackbar`, `Dialog` y `Portal` (ADR-0004), y una hoja inferior
propia con su gesto y su foco accesible es justo lo que esa regla evita construir a mano.
`PickerDialog` reutiliza el aspecto de `shared/ui/Dialog.tsx`.

### El push y la reconciliación van fuera de la vista con `key`

`ItemsScreen` tiene ahora un componente intermedio, `ActiveList`, que no se vuelve a montar al
cambiar de lista. Si el registro del token viviera dentro de la vista con `key`, cada cambio
lanzaría una RPC por lista.

### El fixture de los tests de hooks va en `__fixtures__/`

Jest trata como test cualquier fichero dentro de `__tests__/`, y un helper sin `it` hace fallar la
suite. `hooks/__fixtures__/query-wrapper.tsx` da el `QueryClient` y el envoltorio.

### `test:rls` usa comunidades propias para el caso nuevo

Las dos listas de la prueba se crean aparte en vez de reutilizar A y B, porque varias
comprobaciones posteriores cuentan los miembros de B y un invitado más las habría descuadrado.

### La prueba en dispositivo va con un APK nuevo, la 1.3.0, y no por aire

La rama lleva además la subida a SDK 57, que el usuario decidió al actualizarse los dispositivos
de prueba. El APK instalado, la 1.2.0, es SDK 54, y el `runtimeVersion` sale de la `version` de
`app.json`. Publicar un update con la `version` sin tocar habría mandado un bundle de SDK 57 a
todos los móviles con la 1.2.0. Se subió a 1.3.0 y se lanzó `eas build --profile preview`: quien
tenga la 1.2.0 se queda como está.

El primer build falló en `npm ci` porque a `package-lock.json` le faltaban nueve paquetes de la
subida. Se regeneró con `npm install` y `npm ci --dry-run` pasa.

### Los parches de Expo se alinearon aparte, en la 1.3.1

El build de la 1.3.0 salió con `expo doctor` avisando de 19 paquetes de Expo algún parche por
detrás de lo que espera SDK 57. No se tocaron con ese build en marcha: varios son módulos nativos
(`expo-updates`, `expo-notifications`, `expo-router`) y cambiarlos en local después de subir el
árbol dejaría el JS desalineado con el binario, que es el mismo problema de arriba en pequeño.

El 2026-10-09, con el build terminado, se lanzó `npx expo install --fix` y se subió la `version`
a 1.3.1. Tres cosas que deja:

- El comando añadió por su cuenta tres config plugins a `app.json`: `expo-image`,
  `expo-localization` y `expo-sharing`. Es configuración nativa, otro motivo para que esto vaya
  en build nuevo y no por aire.
- `typescript` está en `expo.install.exclude` de `package.json`. SDK 57 espera la 6.0 y el
  proyecto sigue en 5.9: es un salto mayor que no entra en el APK y merece su propia pasada de
  typecheck y lint. Sin esa exclusión `expo doctor` falla siempre por lo mismo y tapa lo demás.
- Comprobado después: `expo-doctor` 21/21, `npm ci --dry-run`, typecheck, lint sin errores, 483
  tests y `expo export --platform android`.

La 1.3.0 queda como build de paso. Un update por aire desde este árbol va a la 1.3.1, no a ella.

## 6. Deuda asumida

- TypeScript 6, excluido a propósito de la comprobación de Expo.
- `docs/guias/auditoria-dependencias.md` y ADR-0008 siguen razonando con Expo Go 54. La guía hay
  que repasarla; el ADR no se edita, y si se quiere MMKV ahora que hay APK propio, es un ADR nuevo.
- No se ha visto en un dispositivo. Hasta recorrer el guion de arriba, la fase no está cerrada.
- Abrir la app en frío tocando una notificación no lleva a ningún sitio concreto. Ya pasaba.
- Si me quitan de una lista, mi token de push sigue guardado en `member_push_tokens`. No llega
  nada, porque `get_community_push_tokens` filtra por `removed_at is null`, pero la fila queda.
- No hay forma de darse de baja uno mismo de una lista. Antes tampoco: el botón solo lo simulaba.

## 7. Fusión de `feat/expo-sdk-57` en `main` (2026-10-11)

### Qué se cambió

La rama `feat/expo-sdk-57` (5 commits, de `4f08737` a `a364876`) se fusionó en `main` (commit `febae87`). Con eso
`main` pasa a ser SDK 57, versión 1.3.1, y contiene el selector de listas de esta fase, `DESIGN.md`
y ADR-0025. Hasta hoy `main` seguía en SDK 54 y versión 1.2.0, mientras los únicos APK descargables
(1.3.0 y 1.3.1, del 2026-10-09) se habían construido desde la rama.

Conflictos: uno solo, `docs/phases/fase-14.md`. Las dos líneas habían añadido una sección al final
del fichero: la rama, «4. Decisiones sobre la marcha» (2026-10-05); `main`, «Utillaje · Agentes del
proyecto» (2026-10-11). Se conservan las dos, en orden cronológico. `CLAUDE.md` y `eslint.config.js`
se fusionaron sin conflicto: el primero queda con el texto de SDK y de fase de la rama y con los
agentes y el plugin `pr-review-toolkit` de `main`; el segundo, con las 8 features en el array.

### Por qué

La auditoría del 2026-10-11 (`docs/auditoria-2026-10-11.md`, apartado 1) encontró que el código
instalado en los móviles no estaba en `main` y que las dos líneas se contradecían en la regla del
SDK. Había que elegir una.

**Alternativa descartada: quedarse en SDK 54 y tirar la rama.** Ahorraba dejar de usar Expo Go en el
móvil de pruebas. A cambio había que portar el selector de listas a SDK 54, dejar huérfano el APK
1.3.1 ya instalado y construir igualmente un APK nuevo de SDK 54, porque el de la 1.2.0 es del
2026-08-03 y no lleva los módulos nativos de las fases 8 a 10 (el intento del 2026-09-08 falló en
Gradle). El límite de SDK 54 era de la app Expo Go de un dispositivo, no de los móviles: un APK
lleva su SDK dentro y se instala igual.

**Alternativa descartada: mantener las dos líneas en paralelo.** Cada cambio se haría y se probaría
dos veces, para dar servicio a un APK que de todas formas hay que sustituir.

### Qué implica

- **Expo Go de SDK 54 ya no abre este proyecto.** Se prueba con el APK del perfil `preview` o con un
  development build (`npx eas-cli@latest build --platform android --profile development`), que hace
  el papel de Expo Go con el SDK y los módulos nativos del proyecto: mismo `npx expo start`, mismo
  QR. Pide build nuevo solo cuando cambia algo nativo. El development build no se ha lanzado
  todavía.
- **Un `eas update` desde `main` va ahora a la runtime 1.3.1**, no a la 1.2.0. Los móviles con el
  APK 1.2.0 no reciben nada de aquí en adelante.
- **La runtime 1.2.0 tiene publicados dos updates que su APK no puede ejecutar** («Fases 11-13»,
  grupo `5b55fc8d`, y «Fase 14», grupo `b318117c`): importan `expo-print`, `expo-sharing`,
  `expo-notifications` y `expo-device`, que el APK del 2026-08-03 no lleva. No se ha tocado; es el
  incremento 2 del plan de la auditoría.
- **Los enlaces de descarga de EAS caducan.** El del APK 1.3.1 vence el 2026-10-23. Para repartirlo
  después hace falta otro build o colgar el APK en un sitio estable.
- Esta copia del repo no tiene `.env` ni está enlazada a Supabase (`supabase link`), así que
  `test:rls`, `test:realtime` y `supabase migration list` no se pudieron ejecutar aquí.

### Verificación tras la fusión

| Comprobación                         | Resultado                                              |
| ------------------------------------ | ------------------------------------------------------ |
| `npm ci`                             | Correcto, Expo 57.0.27                                 |
| `npm run lint`                       | 0 errores, 9 avisos (`react-hooks/set-state-in-effect`) |
| `npm run typecheck`                  | Limpio                                                 |
| `npm test`                           | 66 suites, 483 tests en verde                          |
| `npx expo export --platform android` | Bundle generado (7,2 MB)                               |
| `npx expo-doctor`                    | 21/21                                                  |
| `npm run test:rls`                   | No ejecutado: falta `.env`                             |
| `npm run test:realtime`              | No ejecutado: falta `.env`                             |
| Android real                         | Pendiente                                              |

El lint pasa ya con `meal-planner`, `notifications` y `recipes` dentro del array `features`, cosa
que la rama no había comprobado: allí faltaban.

### Qué queda sin arreglar en la documentación

El agente `docs-drift-auditor` se volvió a lanzar tras la fusión, con alcance `CLAUDE.md`,
`docs/guias/despliegue.md`, este diario y los dos README: 35 discrepancias. Se corrigieron en el
mismo incremento las que eran consecuencia directa de la fusión y estaban comprobadas contra el
código:

- `CLAUDE.md`: recuento de `test:realtime` (18/18, eran 15/15), `npx expo start` ya no es «QR para
  Expo Go», lista de features y de rutas, el motivo de la regla de MMKV y la cabecera «fases 0 → 4».
- `docs/guias/despliegue.md`: el bucle diario es el development build (opción C nueva), los config
  plugins y `expo install --fix` cuentan como cambio nativo, el enlace del APK caduca, los tres
  canales, `SENTRY_DISABLE_AUTO_UPLOAD` y `EXPO_PUBLIC_SENTRY_DSN`, y el estado de las dos runtimes.
- `README.md` y `docs/README.md`: versiones, recuentos (66 suites y 483 tests, RLS 70/70), los ADR
  0023 y 0024 que faltaban en la tabla y las fases 13 y 14 que faltaban en el índice.

**Lo que se dejó sin tocar a propósito**, para el incremento 10:

- El bloque de estado de `CLAUDE.md` que cuenta las fases 5 y 6 en presente. Reescribirlo obliga a
  decidir si las fases 7 a 14 se dan por «cerradas» sin prueba en dispositivo, y esa decisión es del
  usuario.
- «Los diez ficheros de `lib/`», las variables de entorno y la fecha de los plugins en `CLAUDE.md`.
- El aviso sobre Sentry en el perfil `production` y sobre FCM en la guía de despliegue: son
  deducciones del agente que nadie ha comprobado con un build.
- Los diarios de las fases 7 a 14, que no entraban en el alcance.

### Decisiones de la rama que no estaban escritas

- **`SENTRY_DISABLE_AUTO_UPLOAD=true` en el perfil `preview` de `eas.json`.** Entró en el commit
  `1fc0dab` sin documentar. Apaga la subida de sourcemaps para que el APK compile sin token de
  Sentry; a cambio, las trazas de un APK `preview` llegan sin desofuscar. Ahora está en la guía de
  despliegue (apartado 2).
- **Tres dependencias de desarrollo nuevas**: `@react-native/jest-preset`, `react-test-renderer` y
  `test-renderer`. Llegaron con la subida a SDK 57 y ningún documento dice por qué hace falta cada
  una. Queda por averiguar y escribir.

## 8. Republicación del último update válido de la runtime 1.2.0 (2026-10-11)

Incremento 2 del plan de `docs/auditoria-2026-10-11.md` (apartado 7). No toca `src/` ni SQL. Los
comandos los lanza el usuario; aquí queda qué se comprobó antes y por qué se hace así.

### Qué pasó

El único APK de la 1.2.0 es del 2026-08-03. Después entraron en el repo módulos nativos que ese
binario no lleva, sin subir la `version` de `app.json`, y como el `runtimeVersion` sale de esa
`version`, EAS siguió dando por compatibles con él los updates publicados desde entonces. El
2026-09-08 se publicaron dos:

| Grupo      | Mensaje                                             | Qué importa que el APK no tiene                                                           |
| ---------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `5b55fc8d` | Fases 11-13: recetas, planificador de menus y fotos | `expo-print`, `expo-sharing`, `@sentry/react-native`, `expo-notifications`, `expo-device` |
| `b318117c` | Fase 14: Modo supermercado y categorias             | Lo anterior y `expo-keep-awake` como import directo                                       |

El último grupo anterior a todo eso es `96f20bba-9b89-42f7-af7f-a56f09441436` («Rebuild expense
split UI into separate routes», 2026-09-03).

### Qué se comprobó

Todo con `git`, sin tocar EAS. El APK se construyó desde el commit «Fase 3» del 2026-08-03, que en
este historial es `307ac3f`; el `8dbcee7` que apunta EAS no existe aquí porque el historial se
reescribió después (ver `fase-5.md`).

| Comprobación                                                             | Resultado                                                                                                                                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commits con el mensaje del grupo                                         | `a1bac0d` y `f7349b3`, los dos del 2026-09-03. Solo difieren en `CLAUDE.md` y el documento maestro: mismo JS                                                                    |
| `app.json` de `307ac3f` frente a `f7349b3`                               | Idéntico: misma `version` 1.2.0, mismos plugins                                                                                                                                 |
| `dependencies` de `307ac3f` frente a `f7349b3`                           | Entran tres: `@tanstack/query-async-storage-persister`, `@tanstack/react-query-persist-client` y `expo-modules-core`                                                            |
| ¿Alguna de las tres pide binario nuevo?                                  | No. Las dos de TanStack son JS puro; `expo-modules-core@3.0.30` ya estaba en el `package-lock.json` del APK, misma versión, como transitiva de `expo`                           |
| Imports de `src/` en `f7349b3` que no están en el `package.json` del APK | Solo esas tres                                                                                                                                                                  |
| Primer commit incompatible                                               | `074adc2` (Fase 8, 2026-09-05): entran `expo-print` y `expo-sharing`                                                                                                            |
| RPC que llama ese JS frente al esquema actual                            | `create_community`, `join_community`, `rotate_join_code`, `create_expense_with_shares` y `search_catalog` siguen en las migraciones con la firma y el retorno que ese JS espera |

Son las mismas dependencias que las del grupo `1c2955a1` (commit `9b5a03c`), que sí se vio
funcionando en los dos móviles (`fase-6.md`, Tarea 3).

**Lo que no se pudo confirmar:** que el grupo `96f20bba` saliera de `a1bac0d` o de `f7349b3`. Se
deduce del mensaje y de la fecha. `eas` no está instalado en la máquina donde se hizo esto y
`npx eas-cli` no tenía sesión iniciada. Por eso el primer paso de abajo es mirarlo. Tampoco se
contrastó el esquema contra el proyecto remoto, solo contra `supabase/migrations/`: esta copia no
tiene `.env` ni está enlazada.

### Qué se hace

Dos pasos, en este orden, desde la raíz del repo. Los lanza el usuario.

**Paso 1. Confirmar el grupo.** Solo lee.

```powershell
npx eas-cli@latest update:view 96f20bba-9b89-42f7-af7f-a56f09441436
```

Tiene que decir runtime `1.2.0`, rama `preview` y fecha 2026-09-03. El commit puede no coincidir
con `a1bac0d` ni con `f7349b3` por la reescritura del historial; lo que manda es la fecha, anterior
al 2026-09-05. Apunta el id del update de Android: es el que hoy debería enseñar el pie de un móvil
sano con la 1.2.0. Si la fecha o la runtime no cuadran, no sigas.

**Paso 2. Republicar.** **Sintaxis no ejecutada**: escrita de memoria a partir de la ayuda del CLI.

```powershell
npx eas-cli@latest update:republish --group 96f20bba-9b89-42f7-af7f-a56f09441436 --destination-branch preview --message "Republica 96f20bba: ultimo update compatible con el APK 1.2.0"
```

- Si el CLI rechaza `--destination-branch` junto a `--group`, se quita: el grupo ya es de la rama
  `preview` y sin destino explícito se republica en la suya. **Sintaxis no ejecutada.**
- Se lanza desde `main` aunque `main` sea SDK 57 y versión 1.3.1: republicar reutiliza el bundle ya
  subido con su runtime 1.2.0, no empaqueta el árbol local. **No ejecutado**: es lo que el comando
  dice hacer, no algo visto aquí. Si pidiera exportar o enseñara la runtime 1.3.1, se cancela.
- Los grupos `5b55fc8d` y `b318117c` **no se borran**. Siguen en el historial de la rama, por
  detrás del republicado, y dejan de ser lo que se sirve a la runtime 1.2.0.

### Alternativas descartadas

- **Borrar los dos grupos rotos con `eas update:delete`.** Dejaría a `96f20bba` como último sin
  crear grupo nuevo, a costa de ser irreversible y de borrar la prueba de lo que pasó. Republicar
  consigue lo mismo y se puede deshacer republicando otro.
- **Volver al bundle embebido del APK.** Es el JS del 2026-08-03: no pinta el campo de PIN, y un
  miembro con `pin_hash` puesto recibiría `invalid_pin` desde una app que no puede mandarlo. Es el
  problema que resolvió el update `1c2955a1`.
- **Publicar un update «puente» con el aviso de «instala la versión nueva»** (opción 4 de la
  auditoría). Hay que construirlo desde un árbol compatible con SDK 54 y depende de la tabla de
  versión mínima, que no existe. Es el incremento 5; esto es el parche de hoy.

### Qué implica

- **El pie de un móvil con 1.2.0 enseñará un id nuevo**, el del update republicado, no el de
  `96f20bba`. Se apunta abajo cuando se lance.
- **Llega en dos arranques en frío**: `expo-updates` descarga en uno y aplica en el siguiente. Que
  un móvil con el bundle roto ya cacheado llegue a descargarlo es **deducido, no visto**: la
  comprobación la hace la parte nativa al arrancar, así que debería ocurrir aunque el JS falle. Si
  un móvil no sale de ahí, se le pasa el APK 1.3.1.
- **Al aplicarse se vacía la caché persistida de TanStack Query**, porque `cacheBuster()` de
  `src/shared/lib/query-persister.ts` incluye el id del update. El primer arranque sin red no
  tiene lista.
- **La 1.2.0 queda congelada en el código del 2026-09-03.** Ningún update desde `main` le llega,
  porque van a la runtime 1.3.1. Quien se quede en ella no tiene gestión de miembros, PDF, recetas,
  planificador, modo supermercado ni selector de listas.
- **Quien se quede en la 1.2.0 ve a los miembros archivados como participantes en gastos.** Ese JS
  es anterior a la Fase 7: su `listMembers` pide `members` filtrando solo por `community_id`, sin
  `removed_at is null`, y la política `members_select` es por comunidad y tampoco los oculta. Salen
  también los invitados (`auth_user_id` nulo), como un miembro más. No lo introduce la
  republicación, ya le pasa a cualquier móvil que siga en `96f20bba`, y no tiene arreglo por aire:
  se resuelve instalando la 1.3.1.
- **Corrección a la auditoría:** su apartado 4 dice que `01a0682a` es el id de «Rebuild expense
  split UI». No lo es: es el id de Android del grupo anterior, `1c2955a1` (`fase-6.md`, Tarea 3).
  Un móvil con 1.2.0 que enseñe `01a0682a` está un update por detrás del último válido. Queda
  anotado también en la auditoría, con fecha y sin reescribirla.
- **La regla que evita repetirlo** ya está en `CLAUDE.md` (apartado Stack) y en
  `docs/guias/despliegue.md`: dependencia nativa o config plugin nuevo es `version` nueva y build.
  Que la runtime cambie sola con `fingerprint` es el incremento 5.

### Resultado

Lo rellena el usuario al lanzarlo.

| Dato                                                 | Valor     |
| ---------------------------------------------------- | --------- |
| Paso 1: fecha, runtime y commit del grupo `96f20bba` | Pendiente |
| Paso 1: id del update de Android de `96f20bba`       | Pendiente |
| Paso 2: id del grupo republicado                     | Pendiente |
| Paso 2: id del update de Android republicado         | Pendiente |
| Pie de un móvil con 1.2.0 tras dos arranques en frío | Pendiente |

## 8. Devolver la runtime 1.2.0 a su último update compatible (2026-10-12)

Incremento 2 del plan de `docs/auditoria-2026-10-11.md`.

### Qué problema resuelve

El único APK de la runtime 1.2.0 se construyó el 2026-08-03 14:47 UTC. Los dos updates más recientes
publicados contra esa runtime llevan JS que importa módulos nativos que ese APK no tiene:

| Grupo      | Mensaje                                             | Módulos que el APK no lleva                                   |
| ---------- | --------------------------------------------------- | ------------------------------------------------------------- |
| `5b55fc8d` | Fases 11-13: recetas, planificador de menus y fotos | `expo-print`, `expo-sharing`, `expo-notifications`, `expo-device` |
| `b318117c` | Fase 14: Modo supermercado y categorias             | los mismos                                                    |

EAS sirve siempre el más nuevo de la rama, así que un móvil con la 1.2.0 recibe `b318117c`. Lo que
le pasa al cargarlo es deducido, no visto en un dispositivo: `ItemsScreen` importa
`use-push-notifications.ts`, que carga `expo-notifications` y `expo-device` al importar el módulo.

### Qué se decide

Republicar como último update de la rama `preview`, runtime 1.2.0, el grupo
`96f20bba-9b89-42f7-af7f-a56f09441436` («Rebuild expense split UI into separate routes», del
2026-09-03). Es el último anterior a la Fase 8.

`eas update:republish` no borra nada: publica una copia del grupo elegido con fecha de hoy, que pasa
a ser la más nueva. Los grupos `5b55fc8d` y `b318117c` siguen en el historial.

```bash
npx eas-cli@latest update:republish \
  --group 96f20bba-9b89-42f7-af7f-a56f09441436 \
  --message "Vuelta al ultimo update compatible con el APK 1.2.0 (anterior a Fase 8)"
```

### Cómo se comprobó que ese grupo es compatible

- El APK se construyó desde el commit `8dbcee7` («Fase 3»), que ya no está en el repo porque el
  historial se reescribió después (`docs/phases/fase-5.md`). Su equivalente es `307ac3f`, también
  «Fase 3», con fecha 2026-08-03 14:46 UTC: un minuto antes del build.
- El grupo `96f20bba` corresponde a `f7349b3` (2026-09-03), mismo mensaje. El hash exacto no se pudo
  leer de EAS porque la sesión se había perdido; se identifica por mensaje y fecha.
- Entre `307ac3f` y `f7349b3`, `package.json` solo gana tres dependencias:
  `@tanstack/query-async-storage-persister` y `@tanstack/react-query-persist-client`, que son JS
  puro, y `expo-modules-core`, que todo APK de Expo lleva dentro. `app.json` no cambia: ni
  `plugins` ni `version`.
- Todos los módulos nativos que importa `src/` en `f7349b3` estaban ya en `package.json` en
  `307ac3f`: `expo-router`, `expo-image`, `expo-image-picker`, `expo-image-manipulator`,
  `expo-clipboard`, `expo-localization`, `expo-constants`, `expo-updates`, `expo-status-bar`,
  `react-native-reanimated`, `react-native-safe-area-context`, NetInfo y AsyncStorage.
- Coincide con lo que dice `CLAUDE.md`: RF-9 llegó al móvil el 2026-09-03 con un update sobre el
  APK de la 1.2.0, y la Fase 6 se verificó en dispositivo el 2026-09-04 con él.

### Alternativas descartadas

- **Un update «puente» nuevo con un aviso de «instala la versión nueva».** Es mejor para el usuario,
  pero necesita código nuevo construido en un árbol de SDK 54 y sin los módulos de las fases 8 a 10.
  Va con el aviso de versión del incremento 5. Republicar no cuesta código y corta el daño hoy.
- **Borrar los dos grupos rotos** (`eas update:delete`). No se puede deshacer y no aporta nada que
  no dé la republicación.
- **No hacer nada**, porque esos móviles tienen que instalar el APK 1.3.1 de todas formas. Mientras
  no lo hagan se quedan con una app que puede no abrir.

### Qué implica

- Los móviles con 1.2.0 se quedan en la Fase 6: sin PDF, recetas, menús ni modo supermercado. Para
  tener más, instalan el APK 1.3.1.
- No afecta a los móviles con 1.3.x: es otra runtime.
- **No vuelvas a publicar contra la runtime 1.2.0** desde un árbol posterior a `f7349b3`.
- El servidor ya tiene las migraciones de las fases 7 a 14. El JS de `f7349b3` no filtra
  `removed_at`, así que en esos móviles un miembro archivado se sigue viendo como miembro.

### Cómo verificarlo

1. `npx eas-cli@latest update:list --branch preview --limit 3`: el primero debe ser el republicado,
   runtime 1.2.0, con el mensaje de arriba.
2. En un Android con el APK 1.2.0: abre la app, ciérrala del todo y ábrela otra vez (un update se
   descarga en un arranque y se aplica en el siguiente). Debe abrir y enseñar la lista.
3. El pie debe decir `v1.2.0 · <id>` con un id distinto de `base`.

### Resultado

Republicado el 2026-10-12 por el usuario.

| Dato              | Valor                                                                     |
| ----------------- | ------------------------------------------------------------------------- |
| Rama              | `preview`                                                                 |
| Runtime           | 1.2.0                                                                     |
| Grupo nuevo       | `c3353939-5487-4c66-b64d-6704585b3769`                                    |
| Update de Android | `01a12d00-4848-7bc7-9827-9b7757e93d22` (en el pie se verá `01a12d00`)     |
| Update de iOS     | `01a12d00-4848-753a-82a8-2c633611eed5`                                    |
| Copia de          | `96f20bba-9b89-42f7-af7f-a56f09441436`                                    |

`eas update:list --branch preview --limit 3` lo devuelve el primero, por delante de `b318117c` y
`5b55fc8d`, que siguen en el historial.

**Falta la prueba en dispositivo.** Nadie ha abierto todavía un Android con el APK 1.2.0 después de
republicar. Hasta que se haga el paso 2 de «Cómo verificarlo» y el pie enseñe `v1.2.0 · 01a12d00`,
que el update arregla esos móviles sigue siendo una deducción.

## 9. El PIN sale de `members`: migración A de ADR-0026 (2026-10-12)

Incremento 3 del plan de `docs/auditoria-2026-10-11.md`. Escrita el 2026-10-12. **Aplicada en el
real y en el ensayo sin quedar anotada; se vio el 2026-10-31** (apartado 12).

### Qué se hizo

- [ADR-0026](../adr/ADR-0026-pin-fuera-de-members-y-recuperacion-de-identidad.md): el diseño, sus
  alternativas descartadas y lo que deja sin arreglar.
- `supabase/migrations/20261012120000_member_secrets_and_identity_hardening.sql`: la migración A.
- `scripts/rls-isolation-test.mjs`: de 70 a 93 comprobaciones. Dos de las antiguas exigían que el
  hash fuera legible y ahora no lo piden; otra usaba un código de invitación después de dos
  expulsiones y ahora lo relee, porque expulsar lo rota.
- `docs/guias/ensayar-una-migracion.md`: cómo pasarla por un proyecto de prueba antes del real.
- `.gitignore`: `.env.ensayo`, que llevará una secret key.
- Skill `supabase-data`: el esquema real de `members`, `member_secrets`, los seis estados de
  `join_community`, las funciones internas y la trampa del `lock table`.
- `CLAUDE.md`: la regla de dónde vive el hash y el recuento nuevo de `test:rls`.

### Cómo se llegó al diseño

1. Primer diseño, una sola migración. `migration-reviewer` lo devolvió con cinco bloqueantes: tres
   funciones que nombraban la columna a eliminar y habrían reventado en su primera llamada; adoptar
   una fila teniendo ya otra acababa en un `23505`; el límite de intentos se saltaba con peticiones
   en paralelo; el cálculo del riesgo de fuerza bruta partía de que el atacante pierde el código a
   los 7 días, y un compañero de lista no lo pierde nunca; y un admin único sin PIN se quedaba sin
   forma de recuperar su lista.
2. Cuatro decisiones del usuario, el 2026-10-12: invalidar los PIN que han sido legibles; no
   activar la regla de «fila sin PIN no reclamable» hasta que la app avise; añadir un tope de 20
   fallos por miembro; y ensayar en un proyecto de prueba.
3. Las dos primeras, aplicadas a la vez, se pisaban: invalidar con la regla vieja activa dejaría a
   todos reclamables. Se partió en dos migraciones, A ahora y B con la pantalla. Está razonado al
   principio de «Decisión» en el ADR.
4. Segunda pasada de `migration-reviewer`, ya sobre el `.sql`: lista para ensayar tras corregir el
   `lock table`. Se aplicaron además sus otras correcciones (ver abajo).

### Decisiones sobre la marcha

- **Se bloquea la fila de la comunidad, no la del miembro.** El ADR decía `for update` sobre el
  miembro. Bloquear la comunidad es el mismo bloqueo que ya necesitaban `remove_member`,
  `set_member_admin` y `reset_member_pin`; con uno solo y siempre el primero no hay orden que
  pueda cruzarse. Es `for no key update` para no frenar las altas de artículos y gastos.
- **El fallo de PIN de la dueña de la fila no se anota contra el miembro.** Si no, quien se
  equivoca en su propio móvil se gastaría sus propios intentos de recuperación.
- **`reset_member_pin` desliga los intentos del miembro en vez de borrarlos.** Borrarlos le
  devolvía al atacante sus diez intentos por sesión.
- **La limpieza de intentos de más de 30 días usa `for update skip locked`.** Corre antes de tomar
  el bloqueo de la comunidad y podía cruzarse con `reset_member_pin`.
- **`remove_member` borra los push tokens del expulsado.** No estaba en el ADR; es la misma regla
  que al cambiar una fila de manos.
- **El umbral por sesión (10 en 15 minutos) sigue escrito como literal**, repetido en
  `join_community` y `set_member_pin`. El ADR pedía los umbrales en funciones; se hizo con los dos
  nuevos y no con el antiguo. Deuda menor.
- **Las tres RPC nuevas no tienen adaptador en `data/`.** A propósito: su pantalla es el
  incremento 6. Hasta entonces solo se pueden llamar a mano.

### Lo que el test no cubre

El tope de 20 fallos (el límite de 5 por hora salta antes); soltar una fila con historial y la
herencia del rol de admin; un PIN mal formado en `join_community`; `set_member_pin` sobre una fila
sin PIN; los estados `none` y `exposed` de `my_member_pin_state`; `cannot_reset_self`; que expulsar
a un invitado que nunca entró no rota el código; y la copia de hashes, que en un ensayo vacío corre
con cero filas (la guía dice cómo ejercerla).

### Verificación

| Comprobación                         | Resultado                                              |
| ------------------------------------ | ------------------------------------------------------ |
| `migration-reviewer` sobre el diseño | Listo con cambios; incorporados                        |
| `migration-reviewer` sobre el `.sql` | Lista para ensayar; correcciones aplicadas             |
| `node --check` del test              | Sintaxis correcta                                      |
| `npm run lint` y `npm run typecheck`  | Limpios (0 errores, 9 avisos que ya estaban)           |
| `npm test`                           | Sin repetir: el incremento no toca `src/`              |
| Ejecutar la migración | Aplicada con `db push` (48 sentencias en `schema_migrations`), sin fecha anotada; vista el 2026-10-31 (apartado 12) |
| `npm run test:rls` | 102/102 contra el real, el 2026-11-02 |
| `db.types.ts` | Regenerado el 2026-11-02: sin `members.pin_hash`, con `member_secrets` y las tres RPC del PIN |

### Qué falta, en orden

1. Crear el proyecto de ensayo y seguir `docs/guias/ensayar-una-migracion.md`.
2. En el editor SQL del proyecto real, las tres consultas previas del ADR («Lo que no se ha podido
   comprobar»).
3. `npx supabase db push` al real, `test:rls`, `test:realtime`, regenerar `db.types.ts`.
4. Anotar aquí los resultados.
5. Incremento 6 (pantalla) y, con él, la migración B. **Hasta la B, una fila sin PIN sigue siendo
   reclamable por cualquiera con el código y los PIN antiguos siguen valiendo.**

**Mientras la migración no esté aplicada al proyecto real, `npm run test:rls` contra él falla** en
las comprobaciones nuevas, que llaman a funciones que todavía no existen. No es una regresión.

Nota del 2026-10-31: los pasos 1 a 3 de esta lista ya no valen tal cual, porque la migración está
aplicada en los dos proyectos. Lo que queda está en el apartado 12.

## 10. Recetas entre comunidades, miembros archivados y permisos (2026-10-12)

Incremento 4 del plan de `docs/auditoria-2026-10-11.md` (fallos 3, 12 y 24). Escrita el
2026-10-12. **Aplicada en el real y en el ensayo sin quedar anotada; se vio el 2026-10-31**
(apartado 12).

### Qué se hizo

`supabase/migrations/20261012130000_recipes_isolation_and_archived_members.sql`. Ninguna firma
cambia.

| Problema                                                                          | Arreglo                                                                    |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `save_recipe` sobrescribía la receta de otra comunidad sabiendo su uuid           | `where r.community_id = excluded.community_id` en el `do update`, y 42501 si no devuelve fila |
| Un archivado seguía creando gastos y creando, editando o borrando recetas         | `removed_at is null` en `create_expense_with_shares`, `save_recipe` y `delete_recipe` |
| Un gasto aceptaba como pagador, en sus cuotas o como artículo ids de otra lista   | Validación antes del insert: `member_not_in_community`, `item_not_in_community` (23503) |
| Un hueco del menú aceptaba una receta de otra lista                               | Validación en `upsert_meal_slot`: `recipe_not_in_community` (23503)        |
| Siete funciones `security definer` sin `revoke`/`grant`                           | Añadidos, con su firma exacta                                              |
| `recipe_ingredients` publicada en Realtime sin `community_id`                     | Fuera de la publicación                                                    |

`scripts/rls-isolation-test.mjs` pasa de 93 a 102 comprobaciones (las cuatro últimas son las de
la escritura directa, más abajo). Las cinco primeras: el secuestro de una receta con un
id ajeno y la comunidad propia (antes solo se probaba un id nuevo en comunidad ajena), un archivado
que intenta escribir, una receta ajena en el menú, un pagador de otra lista, y que `anon` recibe
`permission denied` en las siete funciones.

### Decisiones sobre la marcha

- **Dos validaciones que no estaban en el plan** (pagador, cuotas y artículo del gasto; receta del
  menú). Son el mismo agujero que el de `save_recipe` y `migration-reviewer` las había señalado
  como menores en la auditoría. Los APK instalados no se ven afectados: sacan esos ids de las
  listas de su propia comunidad, y un id inexistente ya daba 23503 por la clave foránea.
- **Un miembro archivado sí puede figurar como pagador o en una cuota.** La validación mira que sea
  de la comunidad, no que esté activo: sus gastos antiguos siguen siendo suyos.
- **`save_recipe` y `delete_recipe` llevan ahora `errcode = '42501'`** en sus excepciones de
  permiso, que antes salían como P0001. El cliente las clasifica igual (`rejected`); solo cambia el
  código que se enseña entre paréntesis.
- **No se documenta en un ADR.** No cambia el modelo de datos: son comprobaciones que las reglas
  existentes ya pedían. El detalle va en la skill `supabase-data`, apartado «Una RPC `security
  definer` comprueba tres cosas a mano».

### La escritura directa en las tablas también se cierra

La primera versión de la migración cerraba la vía de las RPC y dejaba otra abierta: `expenses`,
`expense_shares`, `meal_plan_slots` y `settlements` tenían políticas de `insert` y `update` que
solo miraban `community_id`, así que un cliente modificado podía hacer `POST /rest/v1/expenses` con
un pagador de otra lista y saltarse la validación. Sin fuga de lectura; el daño era enganchar a un
miembro ajeno a un gasto falso (`on delete restrict`), que ya no se podría borrar físicamente.

**El usuario decidió cerrarla el 2026-10-12**, siguiendo la recomendación. Sección 7 de la migración:

| Tabla             | Qué se hace                                   | Por qué                                                         |
| ----------------- | --------------------------------------------- | --------------------------------------------------------------- |
| `expenses`        | Fuera las políticas de `insert` y `update`    | Los clientes solo crean gastos por `create_expense_with_shares` |
| `expense_shares`  | Fuera las de `insert` y `delete`              | Nacen con su gasto y mueren con él en cascada                   |
| `meal_plan_slots` | Fuera las de `insert` y `update`              | Los clientes solo usan `upsert_meal_slot`                       |
| `settlements`     | La de `insert` se queda, endurecida           | Los APK instalados insertan directo; quitarla los rompería      |

Cómo se comprobó que no rompe a nadie: en `src/` y en el commit `f7349b3`, que es el JS que corre
en la runtime 1.2.0, las únicas escrituras directas sobre estas tablas son `expenses.delete`,
`settlements.insert` y `settlements.delete`. `meal_plan_slots` no ha tenido nunca una escritura
directa en todo el historial. Las políticas de `delete` de `expenses`, `settlements` y
`meal_plan_slots` no se tocan.

**Alternativas descartadas:**

- **Una RPC `create_settlement` y quitar la política.** Era lo que se iba a hacer. Obligaba a
  mantener la política vieja hasta que no quedara ningún APK que insertara directo. Endurecerla con
  un `exists` por cada extremo cierra lo mismo hoy y sin tocar el cliente.
- **Clave foránea compuesta** `(paid_by_member_id, community_id) references members (id,
  community_id)`. La invariante quedaría en la base y no en una política, pero pide un `unique`
  nuevo en `members` y reescribir cuatro claves foráneas.
- **Dejarlo como deuda.**

**Qué implica:** quien quiera escribir en `expenses`, `expense_shares` o `meal_plan_slots` desde
la app tiene que hacerlo por una RPC. Un `supabase.from('expenses').insert(...)` en `data/` da
42501. Cuatro comprobaciones nuevas en `test:rls` lo vigilan.

**Deuda que queda, mismo patrón:** `recipes`, `recipe_ingredients` y `member_push_tokens` tienen
RPC y además políticas de `insert` y `update`. En HEAD ningún cliente escribe directo en ellas. No
se tocaron en esta migración: `recipes.community_id` sí lo comprueba la política, y lo que se salta
es la validación de título y raciones, que no es un problema de aislamiento.

### Lo que el test no cubre

`delete_recipe` por un archivado; un `member_id` ajeno dentro de `p_shares` (solo se prueba el
pagador); `item_not_in_community`; un `update` directo en `expenses` o `meal_plan_slots`; y un
`insert` o `delete` directo en `expense_shares`. Estas tres últimas dependen de que el nombre de la
política borrada esté bien escrito: se comprobó leyendo, y el 2026-11-02 lo confirmó la consulta de `pg_policies` en el
real (apartado 12, fila c5).

### Verificación

| Comprobación                         | Resultado                                               |
| ------------------------------------ | ------------------------------------------------------- |
| `migration-reviewer` sobre el `.sql` | Dos pasadas (la segunda, sobre el cierre de la escritura directa): lista para ensayar |
| `node --check` del test              | Sintaxis correcta                                       |
| Ejecutar la migración | Aplicada con `db push` (29 sentencias en `schema_migrations`), sin fecha anotada; vista el 2026-10-31 (apartado 12) |
| `npm run test:rls` (102/102) | 102/102 contra el real, el 2026-11-02 |
| `db.types.ts` | Regenerado el 2026-11-02: ninguna línea del diff viene de esta migración |

## 11. Montaje del método de trabajo (2026-10-31)

### Qué había antes

Un `CLAUDE.md` de 552 líneas que mezclaba las reglas, el estado de las fases 5, 6 y 15 y la
historia de cada regla, y un único hook que bloqueaba `git commit` y `git push`. Lo demás dependía de
que la sesión se acordara, y hubo veces en que no: tres features fuera del lint durante semanas y
dos updates publicados contra la runtime 1.2.0 sin subir la `version`. El plan de arreglos de esta
fase vivía en la auditoría y en el traspaso, y cada sesión tenía que buscar por dónde iba.

### Qué se ha montado

Alejandro pidió aplicar aquí el método de `METODO-PARA-PROYECTO-NUEVO.md` y
`PIEZAS-PARA-PROYECTO-NUEVO.md`, con su repo DietMetric como referencia. La pieza a pieza está en
[`docs/tecnica/METODO-DE-TRABAJO.md`](../tecnica/METODO-DE-TRABAJO.md) y la decisión en
[ADR-0027](../adr/ADR-0027-metodo-de-trabajo-con-paquetes-y-hooks.md). En resumen:

- `docs/plan/`: `ROADMAP.md` con el bloque «Estado», `PREGUNTAS.md` (P-01 a P-03) y
  `prompts/lanzados/T-15.md` para los incrementos 3 y 4.
- `docs/tecnica/`: `METODO-DE-TRABAJO.md`, `STACK.md`, `GLOSARIO.md` y `ESTRUCTURA.md`.
- Seis hooks en `.claude/hooks/`, probados con `npm run test:hooks` (89/89).
- Skills nuevas: `adr`, `documentar-cambio`, `cerrar-paquete`, `prompt-de-paquete`,
  `probar-en-android`, y las dos que solo lanza Alejandro, `publicar-version` y `aplicar-migracion`.
- Agentes nuevos: `revisor-documentacion`, `revisor-interfaz` e `investigador-datos`.
- Tests nuevos: `forbidden-claims.test.ts` (regla 6) y `repository-rules.test.ts`.
- `CLAUDE.md` rehecho con la forma del de DietMetric; `~/.claude/CLAUDE.md` creado con el estilo
  común a todos los proyectos.
- `.gitattributes` con `eol=lf`, `scripts/block-git-write-commands.mjs` borrado (lo sustituye
  `.claude/hooks/bloquear-escrituras-git.mjs`) y el plugin `skill-creator` activado.

### Qué decisión costó tomar

Cuánto mover `docs/`. El método quiere `docs/tecnica/adr/NNNN` y `docs/aprende/diario/`; aquí hay
26 ADR y 16 diarios enlazados desde las skills, los agentes y entre sí. Alejandro eligió adaptar sin
mover: se añaden `plan/` y `tecnica/`, y los paquetes llevan el número de su fase para que el diario
siga siendo `fase-N.md`.

La segunda fue qué piezas del método no entraban. Las plantillas suponen un backend propio con API,
fuentes que se piden a mano y un dominio que predice; aquí el backend es Supabase con RLS, la única
fuente es el catálogo y el dominio son repartos y agrupaciones. Lo que se dejó fuera, con su
motivo, está en el apartado 8 de `METODO-DE-TRABAJO.md`. A cambio entraron dos cosas que el método
no trae: el hook bloquea también `eas update/build/submit` y `supabase db push`, que llegan a los
móviles y a la base de otras personas, y la prueba se describe para un Android real en vez de un
navegador.

### Qué se rompió por el camino

- El test de la regla 6 encontró el primer día que el diálogo de fin de compra prometía que la
  lista «se mantiene actualizada para el resto del grupo», también en modo avión. Se cambió el texto
  en `es.json` y `en.json`; Alejandro lo confirmó en P-01 el 2026-11-02.
- El hook `comprobar-nucleo` usaba el patrón `/domain/`, que en Windows Jest no sabe leer. Habría
  dado por buenos unos tests que no ejecutaba. Se arregló y se comprobó con un test en rojo puesto a
  propósito (apartado 9 de `METODO-DE-TRABAJO.md`).
- La expresión del método para reconocer un ADR aceptado solo leía una de las tres formas en que los
  ADR de este repo escriben su estado.

### Verificación

| Comprobación          | Resultado                                    |
| --------------------- | -------------------------------------------- |
| `npm test`            | 68 suites, 490 tests en verde                |
| `npm run test:hooks`  | 89/89                                        |
| `npm run lint`        | 0 errores, los 9 avisos que ya había         |
| `npm run typecheck`   | Limpio                                       |
| `comprobar-nucleo`    | Verde en 27 s; con un test en rojo devuelve 2 |

### Qué queda pendiente

- P-01, P-02 y P-03 de `docs/plan/PREGUNTAS.md`, respondidas el 2026-11-02 (ver «Decisiones sobre la
  marcha» del apartado 13). La P-02 quedó en 48 dp antes del incremento 6, que pinta pantallas.
- Los hooks nuevos solo se cargan al abrir una sesión nueva. Esta sesión los probó con
  `test-hooks.mjs`, no en uso real.
- Hay dos apartados numerados como «8» en este diario (Republicación y Devolver la runtime 1.2.0).
  No se renumeran porque otros documentos citan «apartado 8» y «apartado 9».

## 12. Las migraciones de los incrementos 3 y 4 ya estaban aplicadas (2026-10-31)

Al enlazar la CLI para ensayar las migraciones de los apartados 9 y 10, salió que no había nada que
aplicar. Este apartado recoge lo que se vio y lo que falta para dar los incrementos por cerrados.
El prompt de ese cierre está en `docs/plan/prompts/lanzados/T-15.md`.

### Qué se vio

| Comprobación | Proyecto | Resultado |
| --- | --- | --- |
| `npx supabase migration list --linked` | Ensayo (`dmbghwxsjjcxzbjblbzi`) | Las 24, con `local` y `remote`, incluidas `20261012120000` y `20261012130000` |
| `npx supabase migration list --linked` | Real (`mnjhkqpeeivitpfejoxq`) | Lo mismo: ninguna pendiente |
| `GET members?select=pin_hash&limit=0`, publishable key | Real | `42703 column members.pin_hash does not exist` |
| `GET member_secrets?select=member_id&limit=0`, publishable key | Real | `42501 permission denied for table member_secrets` |
| `grep pin_hash src/` | — | Solo en `db.types.ts` y como dato falso en `observability.test.ts` |
| `db.types.ts` | — | Sin regenerar: declara `members.pin_hash` y no tiene `member_secrets` ni las RPC del PIN |

La columna se eliminó y la tabla existe, así que no es un `migration repair` que solo marcara el
historial: el esquema real es el de las dos migraciones. Las dos peticiones con `limit=0` no
devuelven filas. `supabase db dump` no sirve para mirar el esquema en esta máquina porque pide
Docker.

### Qué no se sabe

Quién las aplicó ni cuándo. `docs/traspaso-2026-10-12.md` proponía el commit
`feat(db): migraciones ... aplicadas, db.types regenerado`, que no está en `git log`: lo más
probable es que se lanzara el `db push` del traspaso y se quedara a medias antes de regenerar los
tipos y documentar. Tampoco se sabe si se ensayó la copia de hashes con filas, pero eso ya da
igual: la migración aborta si copia menos hashes de los que había, así que aplicada con `db push`
no puede haber perdido ninguno.

### Qué implica

- **La app compila contra un esquema que no existe.** No rompe nada hoy porque nadie lee
  `pin_hash`, pero el adaptador de las RPC del PIN (incremento 6) no se puede escribir hasta
  regenerar los tipos.
- **La suplantación sigue abierta hasta la migración B**, como dice ADR-0026: los PIN antiguos
  siguen valiendo y una fila sin PIN la reclama cualquiera con el código.
- `test:rls` no se ha corrido nunca contra este esquema. Hasta que dé 102/102, el aislamiento de
  recetas y gastos de la migración del apartado 10 está aplicado sin probar.

### Qué falta para cerrar los incrementos 3 y 4

1. Las comprobaciones del prompt en el editor SQL del real: el estado de `member_secrets`, cómo se
   aplicaron (`supabase_migrations.schema_migrations`), las consultas de ADR-0026 y que ninguna
   función tenga dos sobrecargas.
2. Regenerar `db.types.ts`, y después typecheck, lint y `npm test`.
3. `npm run test:rls` (102/102) y `npm run test:realtime` (18/18) contra el real.
4. El guion corto en el Android con el APK 1.3.1: unirse, volver a entrar y equivocarse de PIN
   (hecho, apartado 13).
5. Las líneas de estado de ADR-0026, `docs/README.md` y `CLAUDE.md`.

### Cierre de las comprobaciones (2026-11-02)

La CLI apuntaba al real (`supabase/.temp/project-ref`) y `migration list --linked` daba las 24 sin
pendientes. Las comprobaciones del prompt se lanzaron en el editor SQL del real como una sola
consulta, porque el editor solo enseña el resultado de la última sentencia. Son las cuatro del
prompt del incremento, con cuatro filas más (c5 a c8) para lo que los apartados 9 y 10 daban por
pendiente de confirmar tras aplicar. Solo lee; se puede repetir tal cual:

```sql
select 'c1a member_secrets por exposed' as check_name,
       coalesce((select string_agg(exposed::text || ': ' || n, ', ' order by exposed)
                   from (select exposed, count(*) n from member_secrets group by 1) t), 'sin filas') as result
union all
select 'c1b activos sin fila en member_secrets',
       (select count(*) from members m left join member_secrets s on s.member_id = m.id
         where m.removed_at is null and s.member_id is null)::text
union all
select 'c1c de ellos, con sesión / invitados',
       (select count(*) filter (where m.auth_user_id is not null) || ' / ' ||
               count(*) filter (where m.auth_user_id is null)
          from members m left join member_secrets s on s.member_id = m.id
         where m.removed_at is null and s.member_id is null)
union all
select 'c2 schema_migrations',
       (select string_agg(j->>'version' || ' ' || coalesce(j->>'name', '-') ||
                          ' by=' || coalesce(j->>'created_by', '-') ||
                          ' n_statements=' || coalesce(jsonb_array_length(j->'statements'), 0),
                          ' | ' order by j->>'version')
          from (select to_jsonb(sm) j from supabase_migrations.schema_migrations sm
                 where version >= '20261012') t)
union all
select 'c3a funciones que nombran pin_hash',
       (select string_agg(oid::regprocedure::text, ', ' order by oid::regprocedure::text)
          from pg_proc where prosrc ilike '%pin_hash%')
union all
select 'c3b listas sin admin con sesión',
       (select count(*) from communities c
         where not exists (select 1 from members m where m.community_id = c.id and m.removed_at is null
                             and m.is_admin and m.auth_user_id is not null))::text
union all
select 'c3c authenticated ejecuta generate_join_code() / store_member_pin()',
       has_function_privilege('authenticated', 'generate_join_code()', 'execute')::text || ' / ' ||
       has_function_privilege('authenticated', 'store_member_pin(uuid,text)', 'execute')::text
union all
select 'c3d antes de la B: listas con un admin con sesión y sin PIN',
       (select count(*) from communities c
         where (select count(*) from members m where m.community_id = c.id and m.removed_at is null
                  and m.is_admin and m.auth_user_id is not null) = 1
           and exists (select 1 from members m
                        left join member_secrets s on s.member_id = m.id
                       where m.community_id = c.id and m.removed_at is null
                         and m.is_admin and s.member_id is null))::text
union all
select 'c4 firmas y sobrecargas',
       (select string_agg(sig || ' x' || n, ', ' order by sig)
          from (select oid::regprocedure::text sig, count(*) over (partition by proname) n
                  from pg_proc where pronamespace = 'public'::regnamespace
                   and proname in ('join_community', 'set_member_pin', 'reset_member_pin',
                     'my_member_pin_state', 'save_recipe', 'delete_recipe',
                     'create_expense_with_shares', 'upsert_meal_slot')) t)
union all
select 'c5 políticas de gastos y menú',
       (select string_agg(tablename || '.' || policyname || ' ' || cmd, ', ' order by tablename, cmd)
          from pg_policies where tablename in ('expenses', 'expense_shares', 'meal_plan_slots', 'settlements'))
union all
select 'c6 member_secrets: rls / nº políticas / select de authenticated',
       (select relrowsecurity::text from pg_class where oid = 'public.member_secrets'::regclass) || ' / ' ||
       (select count(*) from pg_policies where tablename = 'member_secrets')::text || ' / ' ||
       has_table_privilege('authenticated', 'public.member_secrets', 'select')::text
union all
select 'c7 members.pin_hash existe',
       exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'members' and column_name = 'pin_hash')::text
union all
select 'c8 recipe_ingredients en supabase_realtime',
       exists (select 1 from pg_publication_tables
                where pubname = 'supabase_realtime' and tablename = 'recipe_ingredients')::text;
```

| Fila | Qué mira | Resultado | Lectura |
| --- | --- | --- | --- |
| c1a | `member_secrets` por `exposed` | 120 `true`, 8 `false` | 120 hashes copiados de `members.pin_hash`; 8 PIN puestos después |
| c1b | Miembros activos sin fila en `member_secrets` | 20 | Los que el incremento 6 tiene que llevar a ponerse un PIN |
| c1c | De esos 20, con sesión / invitados | 18 / 2 | |
| c2 | `supabase_migrations.schema_migrations` | `20261012120000` con 48 sentencias y `20261012130000` con 29; `created_by` vacío | `db push`, no `migration repair`: el esquema es el de los ficheros |
| c3a | Funciones cuyo cuerpo nombra `pin_hash` | `join_community`, `set_member_pin`, `store_member_pin` | Las reescritas por la A. `reset_member_pin` no sale porque guarda el hash por `store_member_pin`. Nada creado a mano en el panel |
| c3b | Listas sin un admin con sesión | 0 | El saneado de invitados admin no dejó ninguna lista huérfana |
| c3c | `authenticated` ejecuta `generate_join_code()` / `store_member_pin()` | `true` / `false` | **Hallazgo.** Ver abajo |
| c3d | Listas cuyo único admin con sesión no tiene PIN («antes de la B») | 12 | Cifra para el diseño de la B: esas 12 listas no pueden quedarse sin forma de recuperar al admin |
| c4 | Sobrecargas de las ocho funciones tocadas | Todas `x1` | Sin riesgo de `PGRST203` |
| c5 | Políticas de `expenses`, `expense_shares`, `meal_plan_slots`, `settlements` | `expenses` select y delete; `expense_shares` select; `meal_plan_slots` select y delete; `settlements` select, insert y delete | Lo que pedía la sección 7 de la migración del apartado 10 |
| c6 | `member_secrets`: RLS / políticas / `select` de `authenticated` | `true` / 0 / `false` | Cerrada |
| c7 | ¿Existe `members.pin_hash`? | `false` | |
| c8 | ¿`recipe_ingredients` en `supabase_realtime`? | `false` | |

**El hallazgo de c3c.** `generate_join_code()` es `security definer` y su `revoke` de
`20260718120100` solo nombra a `public` y `anon`; los privilegios por defecto de Supabase dan
`execute` a `authenticated` de forma directa. Es la trampa que la skill `supabase-data` ya contaba
para `store_member_pin`, que sí está bien. No escribe nada y solo devuelve un código que no está en
uso, así que no filtra datos. **Decidido el 2026-11-02**: el `revoke execute ... from
authenticated` va en la migración B del incremento 6, con su comprobación en `test:rls`. Descartado:
una migración propia ahora, un `db push` más al real por algo que hoy no se puede explotar. La skill
decía que no tenía grant a nadie; ya cuenta lo que hay.

**Decidido también**: los 20 miembros sin PIN se quedan así hasta el incremento 6, cuya pantalla se
lo pedirá. Descartado ponérselo desde el editor SQL, que se salta `set_member_pin` y deja a esas
personas con un PIN que no conocen.

| Comprobación | Resultado (2026-11-02) |
| --- | --- |
| `db.types.ts` regenerado desde Git Bash | UTF-8. Diff de +66 y −4, todo de la migración A: fuera `members.pin_hash`; dentro `member_secrets`, `join_attempts.member_id` con su FK, `set_member_pin`, `reset_member_pin`, `my_member_pin_state` y las internas (`store_member_pin`, `is_valid_pin`, `member_has_history`, `pin_attempts_*`). Ninguna línea de la del apartado 10, y nada que no venga de las dos |
| `npm run typecheck` | Limpio. Nada de `src/` necesitó cambios |
| `npm run lint` | 0 errores, los 9 avisos de antes |
| `npm test` | 68 suites, 490 tests, en verde |
| `npm run test:rls` contra el real | 102/102 |
| `npm run test:realtime` contra el real | 18/18 |
| `npm run test:hooks` | 103/103 (89 + los casos nuevos de `adb` y `maestro`, apartado 13) |
| Guion en el Android | **No recorrido.** Ver el apartado 13 |

`member_secrets` aparece en los tipos porque `gen types` lista todas las tablas, tengan o no
permisos; que el cliente no la lee lo dicen c6 y `test:rls`. Las funciones internas salen por lo
mismo, y nadie en `src/` las llama.

Con esto los incrementos 3 y 4 quedan cerrados salvo el paso del Android, que se arrastra al
apartado 13.

## 13. La sesión prueba en el móvil (2026-11-02)

El paso 6 del cierre de los incrementos 3 y 4 era un guion corto en el Android con el APK 1.3.1.
Alejandro contó que a veces el móvil no se actualizaba a la versión que tocaba y no podía probar. Se
montó que la sesión pruebe sola: el POCO F5 por USB, `adb` y Maestro CLI, gratis y fuera de npm.
Las alternativas descartadas (emulador, Firebase Test Lab, Maestro Cloud) y su porqué están en
`docs/tecnica/METODO-DE-TRABAJO.md`, apartado 10; el montaje y la seguridad, en
`docs/guias/e2e-con-maestro.md`.

### Lo que se encontró

- **El POCO tenía la 1.2.0 `base`**, instalada el 2026-08-04 (`dumpsys package`, y el pie de la lista
  lo confirma). Ningún update de la 1.3.x le podía llegar. Era el motivo de que «no se actualizara».
- La 1.2.0 abre y carga su lista contra el esquema ya migrado, sin errores. Es la versión que
  llevan casi todos los móviles instalados, así que cuenta como comprobación de que las dos
  migraciones no los han roto en lo más básico. No se probó unirse ni el PIN con ella.
- Los APK de los builds 1.3.0 y 1.3.1 ya no se pueden descargar de EAS: su enlace responde
  `NoSuchKey`. Hace falta un build nuevo, que Alejandro lanzó el mismo día.
- Maestro no arrancó en el POCO: `DeviceServerDiedException ... during 'deviceInfo'` y ningún
  paquete `dev.mobile.maestro` instalado. Falta el interruptor «Instalar vía USB» de HyperOS.

### Qué se hizo

- `.maestro/pin-unirse.yaml`: el guion del PIN entero (crear como Ana, unirse como Bea, volver a
  entrar como Ana, PIN equivocado, botón atrás), con `clearState` entre pasos para que cada entrada
  sea una sesión nueva. **Sin ejecutar todavía.** Copia el código de invitación con una expresión
  regular y lo normaliza, porque el `<Text>` del código lleva un `accessibilityLabel` con las letras
  separadas; si Maestro devuelve la etiqueta en vez del texto, el `slice(-8)` lo cubre. Se escribe
  el nombre tocando el placeholder porque `JoinCommunityScreen` no tiene `testID` en ese campo:
  añadirlo era tocar `src/` y no habría llegado al APK que se estaba construyendo.
- `.claude/hooks/bloquear-escrituras-git.mjs` deniega `maestro cloud` (de pago, regla 3) y
  `adb uninstall`, también como `adb shell pm uninstall` (borra la app y sus datos). Siete casos más
  en `scripts/test-hooks.mjs`.
- Skills: `probar-en-android` empieza por la prueba de la sesión; `qa-runner` y `cerrar-paquete` la
  citan. `CLAUDE.md`: la regla en «Plataforma» y las órdenes en «Órdenes».
- `docs/guias/e2e-con-maestro.md`, `docs/tecnica/STACK.md` y `METODO-DE-TRABAJO.md`.

### Decisiones sobre la marcha

- **`clearState` en el POCO**, con permiso de Alejandro: la única lista que tenía era de prueba.
  En un móvil con listas de verdad se pregunta antes.
- **`adb` y Maestro en `~/tools`, sin tocar el `PATH` del sistema.** Se quitan borrando la carpeta.
  El coste es que `npm run test:e2e` no los encuentra sin un `export PATH` previo.
- **`camino-feliz.yaml` y `cola-offline.yaml` no se arreglan aquí.** No rellenan el PIN y el primero
  pulsa «Salir de esta lista», que ya no existe. Deuda en el ROADMAP.
- **La skill `supabase-data` estaba duplicada.** Desde la línea 321 repetía sus primeras 306 líneas,
  frontmatter incluido, en medio de `` `^[0-9]{4}$` ``: un `String.replace` interpretó `` $` `` como
  «todo lo anterior a la coincidencia». Se quitó la copia (de 1104 a 798 líneas) comprobando antes con
  `diff` que era idéntica. Quien escriba una skill con un script, que use una función como reemplazo o
  escape el `$`.

### Preparación en el ordenador del POCO (2026-11-02, tarde)

Con el prompt `T-15-preparar-android.md`, se hizo su paso 1 y se paró en el 2, como dice el prompt.

- **Herramientas**: en este ordenador no había `~/tools`. Se instalaron `adb` 37.0.1 y Maestro 2.12.1
  con las órdenes de `e2e-con-maestro.md`, cada descarga en su carpeta, y se miró antes de
  descomprimir que cada zip traía una sola carpeta y ninguna ruta con `..`.
- **Java**: el del sistema es el `1.8.0_511` y Maestro pide 17 o más. Se puso Temurin 21.0.13 en zip
  en `~/tools/jdk-21`, con `JAVA_HOME` solo en la orden. Se descartó el MSI y actualizar el Java 8,
  porque tocan el `PATH` del sistema y otra cosa puede depender del 8. La licencia de OpenJDK (GPLv2
  con Classpath Exception) no está en la lista de la regla 3: Alejandro dio el OK el 2026-11-02, con
  el plan que lo planteaba, porque solo se ejecuta en local y no hay Maestro sin JVM.
- **El móvil**: `adb devices` ve el POCO (`1e5b87b9`) como `unauthorized`. No se ha aceptado el
  diálogo RSA ni mirado la versión instalada.
- **El build**: según `npx eas-cli build:list --platform android --limit 3 --non-interactive` y
  `build:view`, el 1.3.1 nuevo (`08f58498`, campo Commit `64e27b1`, Started at 19:08) seguía
  `in queue` a las 19:40 (terminó después; ver la subsección siguiente). En la misma lista, los dos anteriores (`5f8bd1c3` y `a8a36a6b`) van del
  2026-10-09 al 2026-10-18 entre Started at y Finished at. Sin APK no se instaló nada ni se ejecutó
  el flujo.

### Resultado en el POCO con la 1.3.1 (2026-11-02, noche)

El build `08f58498` terminó a las 20:09, hora local (`completedAt` 19:09:47Z). El APK está en
`~/tools/apk/agora-1.3.1-08f58498.apk`: 122.608.133 bytes, SHA-256
`fffec820418b4419300e67f1e40bb0179fbd1bc5506d0b8e463b8cf523d88f30`.

`adb install -r` falló dos veces con `INSTALL_FAILED_USER_RESTRICTED` hasta que
Alejandro activó «Instalar vía USB» (`getprop persist.security.adbinstall` pasó de vacío a `1`).
Después entró encima de la 1.2.0 sin problema de firma: `versionName=1.3.1`. El pie dice
`v1.3.1 · base`, también tras dos aperturas con `force-stop` entre medias, así que no hay update
por aire publicado para la 1.3.1.

En HyperOS, `launchApp` de Maestro no abre la app: HyperOS lo corta (`MIUILOG- Permission Denied
Activity` en `logcat`), y darle al driver los permisos MIUI 10021, 10020 y 10008 con `appops` no
cambió nada. Funciona partir el guion en cuatro tramos sin `launchApp` y, antes de cada uno, hacer por
`adb` lo que hacía `launchApp clearState`: `pm clear`, `pm grant ... POST_NOTIFICATIONS` (si no, el
diálogo del permiso tapa la app) y `monkey` para abrirla. Los tramos están en el scratchpad de la
sesión, no en `.maestro/`: `pin-unirse.yaml` sigue siendo el guion de referencia para un móvil que
no sea Xiaomi. Además, Maestro desinstala su driver al acabar y lo vuelve a instalar en cada tramo, y
HyperOS rechazó esa instalación en 13 de 18 intentos (`INSTALL_FAILED_USER_RESTRICTED` o
`DeviceServerDiedException ... during 'deviceInfo'`) con el interruptor encendido. Se reintenta hasta
que entra.

El guion del PIN, con la lista «E2E PIN» y el código `M4N-A6XT`:

| Paso | Resultado | Prueba |
| --- | --- | --- |
| 1. Crear la lista como Ana, PIN 1234 | Comprobado con una salvedad: la lista se crea y se entra, pero la aserción «Estás dentro como Ana» falla por el hallazgo 2 | Captura de la lista y del selector, que dice «E2E PIN · Como Ana · ✓ Abierta» |
| 2. Unirse como Bea, PIN 5678 | Comprobado | Maestro, 10 pasos en verde, y captura con «Como Bea» en el selector |
| 3. Ana vuelve desde una sesión nueva con su PIN | Comprobado: entra como Ana y no como «Ana2» | Maestro, 14 pasos en verde, y captura |
| 4. Ana con el PIN 0000 | Comprobado: «El PIN no es correcto para este usuario.» bajo el campo, y no entra | Maestro y captura |
| 5. Atrás tras el PIN equivocado | Comprobado: vuelve a la bienvenida | Maestro y captura |
| Atrás en el selector de listas | Comprobado: cierra el diálogo y deja la lista | Árbol de `uiautomator` y captura |
| Atrás en «Entrar con un código», desde el selector | Comprobado: el teclado se abre solo; el primer atrás lo cierra y el segundo vuelve a la lista | Árbol de `uiautomator` antes y después, y `mInputShown` |
| Sin red: unirse con `ABC-DEFG`, Carla, 1234 | Comprobado. Con `airplane-mode enable` (`airplane_mode_on=1`, sin red por defecto y el ping falla), el botón se queda «ocupado» unos 12 s y sale «No se pudo hablar con el servidor. Revisa la conexión y vuelve a intentarlo.» La regla 6 se cumple: no dice que nada se haya guardado | Seis árboles de `uiautomator` y captura del aviso |

Las capturas se quedan en el scratchpad y no entran en el repo: dos llevan la pantalla de inicio del
móvil, con su fondo. Cada ejecución del tramo 1 deja una lista «E2E PIN» en Supabase; hoy al menos
dos.

Salieron cinco hallazgos. Ninguno se arregla aquí, porque todos piden tocar `src/`:

1. **«Gastos» tumba la app.** Al tocarlo, la pantalla se queda gris y la app desaparece, sin cierre
   nativo. `logcat` dice `Error: cannot add postgres_changes callbacks for realtime:members:<id> after
   subscribe()` en `ExpensesSummary`. Pasó dos veces seguidas (20:24 y 20:26). `subscribeMembers`
   abre el canal `members:<communityId>` cada vez que un componente monta `useCommunityMembers`.
   Según el mensaje, el cliente devuelve el canal que ya estaba suscrito con ese nombre y el segundo
   `.on()` lanza. No se ha mirado si pasa en la 1.2.0. Es lo más grave de la tanda: en la 1.3.1 no se
   puede abrir Gastos.
2. **La cabecera de la lista no cabe.** Con la letra del sistema al 115 % (la del POCO), los cinco
   botones (Modo Compra, Menú, Recetas, PDF y Gastos) se comen el ancho, y la columna del nombre de la
   lista y de «Estás dentro como…» se queda en 19 px (`bounds [66,160][85,769]`). Ni el nombre ni el
   selector de listas se ven. El selector solo se abre tocando ese hueco a ciegas.
3. Al pasar de la 1.2.0 a la 1.3.1, el POCO perdió su lista y abrió en la bienvenida. No se ha
   averiguado por qué. Si pasa en todos los móviles, quien actualice tendrá que volver a entrar con
   código, nombre y PIN. Hay que saberlo antes del incremento 5, que reparte la versión.
4. El código de invitación queda muy abajo. Está en la pantalla de la lista, pero debajo del
   formulario de añadir y del estado vacío: hacen falta dos deslizamientos para verlo. Recién creado
   dice «Caduca dentro de 6 días» en vez de 7.
5. Sin red se tarda 12 s en avisar, y el aviso es el de servidor inalcanzable, no el de «No tienes
   conexión». Se cumple la regla 6, pero quien no tiene red espera sin saber por qué.

Al ver las pantallas, Alejandro pidió rediseñar todas las interfaces, mirando apps parecidas y
patrones actuales, porque «ahora es imposible». Es un paquete aparte (T-16 propuesto, P-04 de
`PREGUNTAS.md`), con su plan y sus prompts, y no entra en este incremento. Superado esa misma
noche: P-04 está respondida y el T-16 aprobado (ver «Decisiones sobre la marcha», abajo).

### Qué falta

1. Los hallazgos 1 y 2, en `src/`. El 1 bloquea Gastos para cualquiera con la 1.3.1. El 1 está
   arreglado en el apartado 14 y visto en el POCO con el update `01a19e5d`; el 2 va al T-16.
2. El 3, investigarlo antes del incremento 5. Averiguado en el apartado 14: la 1.3.1 no borra la
   sesión de nadie.
3. El rediseño: plan y prompts, con el OK de Alejandro. Hecho, ver abajo.
4. Los incrementos 3 y 4 quedan probados en el Android en lo suyo (unirse, PIN, PIN equivocado, atrás
   y sin red). Lo que falla es de otras pantallas.

### Decisiones sobre la marcha (2026-11-02, noche)

- P-04 respondida: A con A1. Rediseño completo en un paquete propio, el T-16, y este orden: el
  arreglo de Gastos ([`prompts/lanzados/T-15-gastos.md`](../plan/prompts/lanzados/T-15-gastos.md), que también
  averigua el hallazgo 3), T-16.1 (herramientas y foto de partida), T-16.2 (diseño sin código), el
  incremento 6 de este paquete con la pantalla del PIN según el diseño nuevo, y el resto del T-16.
  El hallazgo 2 lo resuelven T-16.2 y T-16.3; el 4, T-16.4.
- Lo que el T-15 deja de hacer. Del incremento 7 de la auditoría, los puntos 1 a 3 y los respaldos
  del canal de miembros (punto 7) van al arreglo de Gastos; los puntos 4 a 6, al T-16. Del incremento 8, el bloque 3
  (accesibilidad y diseño) y los mensajes concatenados de miembros van al T-16. El reparto exacto,
  en la ficha del T-16 del ROADMAP, «Absorbe».
- ADR-0028 queda para la navegación del T-16.2. Si la migración B del incremento 6 se aparta de
  ADR-0026, su ADR será el siguiente libre.
- Herramientas miradas y descartadas para el T-16, con su motivo en el prompt del T-16.1: Maestro
  MCP (trae herramientas de Maestro Cloud que se saltarían el hook, y HyperOS sigue sin dejar
  `launchApp`), las skills de Callstack (fuera del marketplace oficial) y `frontend-design` y
  `playground` (son para la web). Lo que sí se monta, un script de inspección y un test de diseño, lo
  decide el T-16.1 con su plan.
- P-01, P-02 y P-03 respondidas el mismo 2026-11-02. P-01: se queda el texto nuevo del diálogo de
  fin de compra. P-02: el área táctil mínima pasa a 48 × 48 dp con 8 dp de separación en las reglas,
  los agentes y las skills; el token `minTouchTarget` sigue en 44 hasta el T-16.3, porque cambiarlo
  es código y descoloca todas las pantallas a la vez. P-03: ADR-0027 aceptado. No queda ninguna
  pregunta abierta.

## 14. El arreglo de Gastos y la lista perdida (2026-11-02)

Prompt: [`prompts/lanzados/T-15-gastos.md`](../plan/prompts/lanzados/T-15-gastos.md). Dos encargos: que Gastos deje
de tumbar la 1.3.1 (hallazgo 1 del apartado 13) y averiguar, sin tocar código, por qué el POCO
perdió su lista al pasar de la 1.2.0 a la 1.3.1 (hallazgo 3). Solo JS: sale por aire.

### Qué pasaba

`useCommunityMembers` era a la vez una lectura y una suscripción: cada componente que lo montaba
llamaba a `subscribeMembers`, que hacía `supabase.channel('members:<id>')`. Leído en el código de
`@supabase/realtime-js` 2.110.7, que es lo instalado (context7 pedía autenticarse):

- `channel(topic)` devuelve el canal que ya exista con ese nombre, no uno nuevo.
- `.on()` lanza si ese canal está en `joining` o `joined`.
- `removeChannel` no lo quita en el acto: lo deja en `leaving` hasta que el servidor confirma.

`ExpensesSummary` llama a `useCommunityMembers` dos veces, una para los activos y otra con
`includeArchived`. La segunda recibía el canal de la primera, ya en `joining`, y su `.on()` lanzaba.
Es el `cannot add postgres_changes callbacks for realtime:members:<id> after subscribe()` del
`logcat`.

El primer test, `use-community-members.test.tsx`, monta el `RealtimeClient` real con un socket que
nunca conecta (`src/shared/lib/__fixtures__/offline-realtime.ts`) y una pantalla que lee los
miembros dos veces. Antes del arreglo fallaba con el mismo mensaje que el POCO. Un doble a mano del
cliente no lo habría reproducido, porque el fallo está justo en que `channel()` devuelve el
existente.

### Qué se hizo

- **La lectura es solo lectura.** `useCommunityMembers` conserva su firma y las cinco pantallas que
  lo usan no cambian. Exporta `allCommunityMembersKey(communityId)`, el prefijo que cubre activos y
  archivados, y los tres hooks de mutación (`use-add-guest`, `use-remove-member`,
  `use-set-member-admin`) invalidan con él en vez de repetir la clave a mano.
- **El canal lo abre `useMembersRealtime`**, con el mismo patrón que `useItemsRealtime`: agrupa los
  eventos en 300 ms, refresca 1500 ms después de `connected`, reprograma si hay una mutación en
  vuelo, refresca al volver a primer plano con `useAppForeground` y no hace nada después del
  cleanup. Devuelve el estado del canal, que de momento no pinta nadie.
- **`MembersRealtime`**, un componente que no pinta nada, lee la lista activa del store y llama al
  hook. Se exporta por `index.ts` y se monta una sola vez en `src/app/_layout.tsx`, dentro de
  `SessionGate`.
- **El puerto**: `subscribeMembers(communityId, { onChange, onStatus })` devuelve la función de baja
  y el tipo `MembersChannelStatus` tiene los tres estados de `items`. El adaptador traduce
  `SUBSCRIBED`, `CHANNEL_ERROR`, `TIMED_OUT` y `CLOSED` y mantiene el
  `filter: community_id=eq.<id>` de la regla 5. Es lo único que cambia en `data/`.

Sin cambios de esquema, RLS ni RPC. `test:realtime` no usa `subscribeMembers` y sigue en 18/18.

### Decisiones

- **Dónde se monta el canal: en la raíz, siguiendo a la lista activa.** El canal no es de ninguna
  pantalla. Montarlo en el componente exterior de `ItemsScreen` volvía a romper con dos `/list`
  apiladas, y un recuento de referencias en `presentation/` metía el estado global que se quería
  evitar. Lo que cuesta: un topic más en el websocket mientras haya lista activa. Un evento que
  llega sin ninguna pantalla de miembros abierta solo marca la caché como vieja y no pide nada.
  Tocar `_layout.tsx`, que no estaba en la lista del prompt, y la firma del puerto lo aprobó
  Alejandro con el plan.
- **Descartado un topic distinto por cada llamada** (`members:<id>:<n>`): abre tantos canales como
  lecturas, cada uno con su refetch, y esconde el fallo en vez de quitarlo. Descartado también un
  registro en `data/`, porque el prompt deja `data/` fuera salvo `subscribeMembers`.
- **El fallo de `leaving` se queda vivo, a propósito.** Si el mismo topic se reabre mientras el
  anterior está en `leaving`, `.on()` no lanza, `subscribe()` no hace nada porque el canal no está
  cerrado y, cuando llega la confirmación de la baja, el canal se cierra sin llamar a `onStatus`.
  Queda muerto y nadie se entera. Con el canal en la raíz solo pasa cambiando de lista A → B → A en
  menos de un viaje al servidor. `architecture-guard` lo señaló y está comprobado en el código. Lo
  arregla un registro de canales con recuento de referencias, en lo que queda del incremento 7.

### Lo que absorbe de la auditoría

Del incremento 7 de [`auditoria-2026-10-11.md`](../auditoria-2026-10-11.md#7-plan-de-arreglos), los
puntos 1, 2 y 3 y, del punto 7, la parte del canal de miembros: el refetch tras `SUBSCRIBED`, el
estado por `onStatus` y `useAppForeground`. Los otros cinco canales siguen como estaban.

### La lista perdida

La 1.3.1 no borra la sesión de los móviles que actualizan, así que no era motivo para pararse.

- La clave `active-community`, la forma de lo que guarda y el almacén de la sesión de Supabase son
  los mismos en `307ac3f`, el commit que puso la `version` en 1.2.0, y en `main`: el store solo se
  movió de carpeta en `9b5a03c` y cambió su import. El test nuevo
  `presentation/stores/__tests__/active-community-store.test.ts` mete el JSON tal como lo guardaba
  la 1.2.0 (`{ state: { membership }, version: 0 }`) y la 1.3.1 lo rehidrata sin tocarlo.
- Entre la instalación de la 1.3.1 (19:13:14Z) y el primer `pm clear` (19:16:39Z), Supabase no
  tiene ningún usuario de auth nuevo. La app usó la sesión que ya tenía guardada.
- Esa sesión es casi seguro la anónima `0e7b790d`. La creó un móvil a las 18:03:04Z, todavía con la
  1.2.0 y antes de conectar el `adb`, y ninguna sesión de Claude hizo nada a esa hora. Renovó su
  token a las 19:06:02Z y nunca ha tenido una fila en `members`. Ningún otro usuario renovó token
  mientras se abría la 1.3.1, y `b885bf74`, el otro candidato, es de otro móvil. Lo comprobó un
  script de solo lectura con la secret key, que se quedó en el scratchpad de la sesión.

Lo que pasó: la 1.2.0 ya había perdido su sesión original antes de las 18:03Z. Hizo
`signInAnonymously` y siguió pintando la lista que tenía en disco, porque la 1.2.0 nunca comprueba si
sigues en ella, y la RLS le devolvía todo vacío. Al abrir la 1.3.1, `useActiveMembershipSync`
(ADR-0025) vio que esa sesión no está en ninguna lista y la mandó a la bienvenida. Es lo que tenía
que hacer, y lo cubre el test «me saca a la portada y lo avisa si no me queda ninguna».

Lo que no queda probado es por qué se cayó la sesión original. Las dos causas posibles son un
refresh token inválido o un usuario de auth borrado por un `npm run users -- --delete-orphans`
lanzado a mano, que los logs de sesión no registran. AsyncStorage del POCO no se pudo leer: `run-as`
falla porque el APK no es depurable.

Para el incremento 5, sin escribir nada aquí:

- **Avisar en Sentry** cuando `ensureSession` crea un usuario y hay una lista guardada en disco. Un
  `captureMessage` y su test, para saber la próxima vez cuándo y en qué versión pasa. Antes hace
  falta `EXPO_PUBLIC_SENTRY_DSN` en `preview`, que sigue sin estar.
- **Ofrecer volver a esa lista** desde la bienvenida, con el código y el nombre ya rellenos, para
  recuperar la fila con el PIN (ADR-0026). Solo JS, en torno a medio día. No sirve a quien no tiene
  PIN, y hoy son 20 miembros activos.

### Revisiones

`architecture-guard` dio seis hallazgos. Los tres primeros están arreglados: el fixture pasó a
`src/shared/lib/__fixtures__/` porque lo usan tests de dos carpetas, importa `RealtimeClient` de
`@supabase/supabase-js` en vez del paquete interno, y las mutaciones invalidan con
`allCommunityMembersKey`. Los otros tres se quedan, cada uno con su sitio:

- El fallo de `leaving` de arriba (A → B → A), al registro del incremento 7.
- `isMutating()` cuenta las mutaciones en pausa de la cola offline, así que sin red el refresco se
  reprograma cada 300 ms hasta que la cola se vacía. No pide nada al servidor, pero el temporizador
  no para. `items` hace lo mismo desde la fase 6. Al incremento 7.
- `useMealPlanWeek` abre `meal_plan_slots:<id>` dentro de la lectura
  (`meal-planner/presentation/hooks/use-meal-planner.ts`), igual que `useRecipes`. Recetas → Menú
  puede repetir el fallo de Gastos. Al incremento 7, apuntado en el ROADMAP.

`pr-review-toolkit:silent-failure-hunter` no estaba disponible en la sesión como tipo de agente, así
que la revisión de fallos silenciosos de los hooks de suscripción se hizo a mano. Salió el mismo
canal muerto de `leaving`. Lo demás aguanta: `removeChannel` nunca rechaza, `invalidateQueries` no
lanza, los temporizadores se limpian y un `CHANNEL_ERROR` lo vuelve a unir Phoenix, que acaba en
`SUBSCRIBED` y refresca. El `err` de `CHANNEL_ERROR` no se registra, igual que en `items`.

### Verificación

Typecheck limpio, lint con 0 errores y los 9 avisos de antes, Jest con 72 suites y 510 tests
(91,16 % de sentencias) y `test:realtime` 18/18 contra el real. Tests nuevos:

| Test | Qué comprueba |
| --- | --- |
| `use-community-members.test.tsx` | Dos lecturas en la misma pantalla no lanzan, y leer no abre ningún canal |
| `use-members-realtime.test.tsx` | Los 11 casos del hook: agrupar, refresco tras `connected`, mutación en vuelo, primer plano, `CHANNEL_ERROR` y `TIMED_OUT` sin lanzar, baja antes de abrir el siguiente y cambio de lista |
| `MembersRealtime.test.tsx` | Miembros sobre Gastos comparte el único canal, cerrar y reabrir Gastos no lo reabre, y cambiar de lista cierra el viejo y abre el nuevo |
| `active-community-store.test.ts` | La 1.3.1 rehidrata la lista activa que guardó la 1.2.0 |

### La prueba en el POCO

Hecha el 2026-11-02 en el POCO F5 (`1e5b87b9`) por `adb`, con `versionName` 1.3.1 y el pie
`v1.3.1 · 01a19e5d`, que es el update `01a19e5d-058a-7002-9677-0864f3e477a7` del canal `preview`
(«Fix Gastos crash: open members channel once»). Las capturas se quedaron en el scratchpad de la
sesión; en logcat no salió ningún error en ningún paso.

| Paso | Resultado |
| --- | --- |
| Abrir Gastos en «E2E PIN» | Abre, con «Todavía no hay gastos». Antes reventaba |
| Miembros encima de Gastos y atrás | Ana (Tú, Admin) y Bea; atrás vuelve a Gastos |
| Lista nueva «E2E Gastos» (Ana, PIN 1234) y Gastos y Miembros en ella | Abren, solo con Ana |
| Volver a «E2E PIN» y abrir Gastos y Miembros | Abren, con Ana y Bea |
| Un miembro nuevo desde otra sesión | Carla entra en «E2E PIN» con un script (sesión anónima y `join_community`, ni `test:realtime` ni el dashboard) y sale en Miembros del POCO en menos de 2 s |
| Sin red: modo avión, cerrar del todo, abrir | Lista y Gastos abren con el aviso «Los cambios de los demás no llegan solos…», sin decir que está al día |
| Quitar el modo avión | Miembros carga Ana, Bea y Carla |

Quedan en Supabase una lista de prueba nueva, «E2E Gastos», y dos miembros nuevos en «E2E PIN»,
Carla y Dani.

Lo que quedaba, recorrido a continuación en el mismo móvil:

- **Cambio rápido A → B → A con Gastos abierto.** De «E2E PIN» a «E2E Gastos», abrir Gastos, atrás,
  y de vuelta a «E2E PIN», todo en 2,2 s (una captura a mitad confirma que Gastos de «E2E Gastos»
  llegó a abrirse). Repetido dos veces, sin error en logcat. Después, Dani entra en «E2E PIN» desde
  otra sesión (22:41:52Z) y sale en Miembros en menos de 2 s, así que el canal de miembros sigue vivo.
  Eso no descarta la trampa de `leaving`: por `adb` no se puede asegurar que la vuelta caiga dentro
  de la ventana en que el servidor aún no ha confirmado la salida. Sigue en el incremento 7.
- **Letra del sistema al máximo** (`font_scale` 2.0, devuelta luego a 1.15). Gastos y Miembros se
  usan enteros y nada se sale de la pantalla. Los títulos se cortan («Re…» en Gastos, «Miembr…» en
  Miembros) y un nombre corto como Carla pasa a «Carl..». La cabecera de la lista desaparece, el
  hallazgo 2 del apartado 13. Al T-16. Cambiar la letra recrea la actividad y la app vuelve a la lista.
- **TalkBack.** Activarlo por `adb` abre su tutorial, que no se deja cerrar con toques inyectados, y
  la voz no se oye desde la sesión, así que se apagó (forzar la parada de TalkBack lo desactiva). Lo
  que se miró es el árbol de accesibilidad, que es lo que TalkBack lee. En Gastos, «Lista»,
  «Miembros de la lista» y «Añadir gasto», los tres como botón. En Miembros, «Volver», «Añadir
  invitado» y, por cada miembro, «Hacer admin» y «Eliminar» con su nombre, todos como botón. Escuchar
  la voz queda para el guion a mano del T-16.

Hallazgos nuevos, ninguno del arreglo:

- Los tres «Hacer admin» de Miembros se anuncian igual, sin el nombre del miembro, al contrario que
  «Eliminar Bea». Con TalkBack no se sabe a quién se hace admin. Al T-16.5.
- Los botones de la cabecera y los de cada miembro miden 121 px de alto en el POCO (440 dpi), unos
  44 dp, y entre «Hacer admin» y «Eliminar» hay 9 px, unos 3 dp. P-02 pide 48 dp y 8 dp de separación;
  si hay `hitSlop`, el árbol no lo enseña. Al T-16, que sube el área táctil.
- Miembros sin red tras un arranque en frío se queda en «Cargando el código…» y sin lista. La query
  `['community-members', id]` no lleva `meta.persist`, así que no hay nada en disco, y el estado de
  carga reutiliza la clave `list.joinCodeLoading`. Al T-16.5, que rehace Miembros.
- La etiqueta «Admin» de Miembros apenas se lee en modo oscuro. Al T-16.3.
- El árbol de accesibilidad de Gastos anuncia «Cargando los gastos…» mientras pinta el estado vacío.
  Al T-16.5.

## 15. La pantalla del PIN y la migración B (2026-11-03)

Prompt: [`prompts/lanzados/T-15.md`](../plan/prompts/lanzados/T-15.md), incremento 6. Las tres RPC del PIN que dejó la
migración A (`set_member_pin`, `my_member_pin_state` y `reset_member_pin`) tenían servidor y no
tenían pantalla. Ahora tienen adaptador, caso de uso con su test y pantalla, con el diseño nuevo de
[`DESIGN.md`](../../DESIGN.md) y de los bocetos. La B de ADR-0026 está diseñada y revisada; la aplica
Alejandro.

### Qué se hizo

- **Datos y dominio.** El puerto de `community` suma `setMyPin`, `myPinState` y `resetMemberPin`, y
  el adaptador los traduce sin escribir frases. En `domain/`, cuatro casos de uso puros:
  `pin-form.ts` valida los tres campos, `change-my-pin.ts` decide si hace falta el PIN actual,
  `pin-reminder.ts` decide qué aviso toca para cada estado (`none`, `exposed`, `set`) y si se puede
  cerrar, y `member-actions.ts` decide qué botones ve cada fila de Miembros. Fijar el PIN no es
  optimista: decide el servidor, como el `join_code` de `create_community`.
- **Pantallas.** `members.tsx` pasa a `members/index.tsx` y nace `members/pin.tsx`, con
  `PinScreen`. `PinReminderCard` sale en la lista cuando no hay PIN o está expuesto. Para el único
  admin sin PIN no lleva «Ahora no», porque si pierde la sesión nadie puede devolverle la lista;
  para el resto, «Ahora no» se guarda en memoria y vuelve en la siguiente apertura. «Restablecer
  PIN» es un botón secundario pequeño en la segunda línea de cada miembro, con confirmación y luego
  el diálogo del temporal, que no se cierra con atrás.
- **Piezas compartidas** que reutiliza el T-16.3: `ScreenHeader`, `ActionBar` y `useSlowPending`,
  que cambia el texto del botón a «Esperando al servidor…» si la respuesta tarda.
- `minTouchTarget` pasa de 44 a 48 (P-02), y con él `Button`, `Input` y su test de tokens.
- Los mensajes de la pantalla de unirse distinguen «ese nombre ya tiene PIN y no es este» de los
  demás estados, con el código entre paréntesis (ADR-0016).

### Decisiones sobre la marcha

- **El teclado.** `ActionBar` usa `KeyboardAvoidingView` con `behavior="padding"` también en
  Android. La documentación oficial de React Native propone `undefined` en Android; en el POCO, con
  `padding`, el botón queda encima del teclado al 100 % y al 200 % de letra. context7 no estaba
  disponible en la sesión (solo ofrecía autenticarse) y se leyó la documentación oficial.
  `react-native-keyboard-controller` resolvía lo mismo, pero es nativo y pedía build nuevo.
- **El PIN temporal vive en `issued-pin-store`, en memoria.** Los callbacks de `mutate()` no corren
  si el componente se desmonta, y el diálogo se desmontaba al refrescar Miembros. Cambiar la letra
  del sistema, el tema o girar el móvil recrea la app y lo pierde: abierto en
  [P-06](../plan/PREGUNTAS.md#p-06--restablecer-otra-vez-un-pin-temporal-que-se-perdió).
- **`gap-3` entre pulsables.** En nativo NativeWind toma 1 rem = 14, así que `gap-2` da 7 dp y no
  llega a los 8 de P-02. `Dialog` y la fila de `PinReminderCard` pasan a `gap-3`, `DESIGN.md` lo
  pide entre pulsables y lo del resto de la app va a
  [P-07](../plan/PREGUNTAS.md#p-07--gap-2-da-7-dp-en-android), para el T-16.3.
- `silent-failure-hunter` se lanzó como agente `general-purpose` con sus instrucciones, porque el
  tipo del plugin no estaba entre los disponibles.

### Calidad

Typecheck limpio. Lint con 0 errores y los 9 avisos de antes. Jest con 81 suites y 596 tests (74 y
530 al empezar). `architecture-guard`, `revisor-interfaz` y `silent-failure-hunter` pasaron en
serie sobre A, B y C.

### La prueba en el POCO

POCO F5 (`1e5b87b9`), `versionName` 1.3.1, pie `v1.3.1 · 01a1a227`: el update
`01a1a227-0b4f-7b45-a5af-4f666516bbe1` del canal `preview` («T-15.6: PIN screen, reminder card and
admin PIN reset»). Con `pm clear` autorizado por Alejandro, que confirmó que el móvil no tenía
ninguna lista importante. Por tramos, como dice `e2e-con-maestro.md`, sobre la lista «PIN c».

| Tramo | Qué se hace                                             | Resultado                                                                                             |
| ----- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| c1a   | Crear «PIN c» como Ana con 1111                         | Entra; sin tarjeta del PIN; código y pie tras hacer scroll                                            |
| c1b   | Miembros, «Tu PIN»: actual 9999, luego 1111, nuevo 2222 | «El PIN actual no coincide», luego «PIN cambiado» y vuelve a Miembros                                 |
| c2    | Unirse como Ana con 1111 y luego con 2222               | El viejo da «Ese nombre ya tiene PIN y no es este», el nuevo entra                                    |
| c3    | Bea entra con 3333                                      | Entra                                                                                                 |
| c4a   | Ana restablece el PIN de Bea                            | Confirmación y diálogo con el temporal; atrás no lo cierra                                            |
| c4b   | «Hecho»                                                 | Cierra el diálogo y no queda ninguno abierto                                                          |
| c5    | Bea entra con el temporal                               | Entra, **sin** la tarjeta «Cambia tu PIN». Con la B ya sale (ver «c5 con la B aplicada»)              |
| u1    | Ana con 0000, atrás, y de nuevo con 2222                | Mensaje del PIN equivocado, atrás vuelve a «Tengo un código», y en Miembros salen Ana y Bea, sin Ana2 |

Medido con `inspect:screen` en `~/tools/capturas/2026-11/t15-6/`: la pantalla del PIN en claro y
oscuro, al 100 % y al 200 %, sale con 0. El diálogo del temporal al 200 % tenía 7 pulsables, ninguno
por debajo de 48 dp, y una separación de 7,3 dp entre «Copiar el PIN» y «Hecho»: la del `gap-2`, ya
corregida en código y sin publicar. Los ajustes del móvil quedaron como estaban (letra 1.15, modo
oscuro).

No comprobado todavía:

- La tarjeta que no se cierra del único admin sin PIN. Hace falta borrar a mano el `member_secrets`
  de Ana en «PIN c», y eso no lo hace la sesión.
- El `gap-3` del diálogo, que necesita otro update.
- c5 tras aplicar la B: hecho el 2026-11-17, ver «c5 con la B aplicada».

### Hallazgos

- **El temporal no salía como expuesto.** `reset_member_pin` lo guarda con `store_member_pin`, que
  pone `exposed = false`, así que `my_member_pin_state` devuelve `set` y Bea no ve que tiene que
  cambiarlo. Lo arregla la B.
- La cabecera aplasta el título también al 100 % de letra, y tapa «Estás dentro como…». Los flujos
  de `.maestro/` esperan ahora el título de la lista («Lista E2E PIN»). Al T-16.3.
- Maestro pierde letras al escribir el código de invitación sin guion: se pasa como `P23-JPMY`.
- `pm clear` borra también el update descargado; la app vuelve a la base y hay que abrirla dos
  veces para que coja el update otra vez.
- Cambiar la letra con el diálogo del temporal abierto lo pierde (P-06).
- `gap-2` son 7 dp en Android (P-07).

### La migración B

Diseño revisado por `migration-reviewer` antes de escribir el SQL, y corregido con lo que encontró.
Lo que cambia, en una migración sin tablas, columnas, políticas ni firmas nuevas:

- Al aplicarla se borran los PIN marcados `exposed` **de las filas con sesión**, cuyo dueño sigue
  dentro y ve «Ponte un PIN». Los de filas sin sesión se quedan: borrarlos las dejaría libres para
  cualquiera con el código. ADR-0026 B.1 decía borrarlos todos.
- Los temporales de antes de la B que nadie ha usado (fila activa sin sesión, con secreto y sin
  `exposed`) pasan a `exposed`, para que quien entre con ellos vea «Cambia tu PIN».
- `join_community` deja de dar una fila sin PIN con dueño a otra sesión y no adopta a un invitado
  sin PIN. Contesta `invalid_pin` si la llamada trae PIN y `username_taken` si no. ADR-0026 B.2
  decía `username_taken` siempre, pero el 1.3.1 siempre manda PIN y con `invalid_pin` le dice al
  dueño con móvil nuevo que pida a un admin que se lo restablezca, en vez de «Prueba con otro». El
  bloqueo va antes de soltar la fila propia de quien llama, para que probar un nombre ajeno no le
  cueste la suya. El fallo cuenta contra la sesión, no contra el miembro.
- `reset_member_pin` guarda el temporal como `exposed`. Se amplía lo que significa la columna: el
  PIN lo conoce alguien más.
- `generate_join_code()` y `join_code_lifetime()` dejan de ser ejecutables por `authenticated`.

Las tres desviaciones del ADR-0026 van en ADR-0029. La consulta «antes de la B» del ADR se queda
corta tras el primer punto, porque un admin con el PIN expuesto pasa a no tener PIN; se lanza
también la ampliada, y otra que cuenta las listas sin ningún admin con un PIN válido. Cifras antes y
después, en el apartado siguiente cuando Alejandro la aplique.

El `.sql` es `supabase/migrations/20261103120000_unclaimable_rows_and_exposed_pins.sql`, y
`migration-reviewer` lo volvió a leer escrito: se puede aplicar, sin nada bloqueante. Lo que salió
de esa segunda pasada:

- **El bloqueo del principio es solo de `member_secrets`, con `lock_timeout` de 5 s.** El borrador
  bloqueaba también `members`, y `set_member_pin`, `reset_member_pin` y `join_community` escriben
  primero `member_secrets` y luego tocan `members`: dos órdenes distintos son un deadlock posible.
  Sin el `lock_timeout`, una transacción larga dejaba a la app esperando detrás de la migración.
- **`20261012120000` abre y cierra su `do` con un solo `$`** (líneas 14 y 17), que Postgres no
  acepta, y aun así consta como aplicada. Lo que corrió se ve en
  `supabase_migrations.schema_migrations`; la consulta va con las de «antes». La B usa `$$`, y el
  ejemplo de la skill `supabase-data` estaba igual de mal: corregido.
- **Para saber qué hash se filtró por `members` ya no basta `exposed`.** Lo dice el `updated_at`
  igual al instante de la A, que se apunta antes de la B con `min(updated_at) where exposed`.
- `scripts/rls-isolation-test.mjs` lleva nueve comprobaciones nuevas: claim con y sin PIN, que el
  intruso no se queda sin su fila ni le roba los avisos al dueño, el dueño entrando sin PIN y
  poniéndolo, el invitado sin PIN, el temporal que sale `exposed` y se limpia con `set_member_pin`,
  los dos `revoke` y que `rotate_join_code` sigue funcionando. Pasan de 102 a 111 con la secret
  key. Antes de aplicar la B fallan las nuevas, que es lo que tienen que hacer. El hook de Prettier
  reformateó el fichero entero al escribir, porque en `HEAD` estaba sin formatear: 23 líneas viejas
  cambian solo de forma.

Alejandro aceptó ADR-0029 el 2026-11-17. La línea `Estado:` de ADR-0026, que el hook no deja tocar
a la sesión, la cambió él.

#### Cifras de antes de la B (2026-11-17)

Sacadas por la sesión con `npx supabase db query --remote --read-only`, en una transacción de solo
lectura contra el real. Las consultas están en el diseño de la B; aquí, lo que dieron:

| Qué | Cifra |
| --- | --- |
| Listas | 90 |
| Listas cuyo único admin no tiene PIN hoy (la consulta del ADR-0026) | 12 |
| Las mismas tras la B, contando que se borran los PIN expuestos | 77 |
| Listas sin ningún admin con un PIN que no esté expuesto | 77 |
| PIN expuestos | 120, todos en filas con sesión (16 de ellas archivadas) |
| PIN expuestos en filas activas sin sesión | 0 |
| Temporales sin usar que pasan a `exposed` | 1 |
| Miembros activos con sesión y sin PIN, hoy y tras la B | 18 y 122 |
| Instante de la A (`updated_at` de los 120 expuestos, mínimo y máximo) | 2026-10-14 19:26:02.274252+00 |

Las 65 listas que la B deja con el admin sin PIN: 64 tienen nombre de prueba (`rls`, `test`,
`prueba`, `e2e`, `maestro`, `debug`…) y ninguna se ha usado en las dos últimas semanas. La que no
lo tiene es «Salamanca», con un miembro y el último artículo del 2026-10-07. Entre las 12 que ya
estaban así está «Casa Alejes», la única lista viva de verdad: 5 miembros, 37 artículos, último
cambio el 2026-11-14. Si su admin pierde la sesión no hay nadie que le restablezca el PIN, con la B
o sin ella; la B solo impide que otro se quede con su fila.

**El fichero de la A que hay en git no es el que corrió.** En `schema_migrations` la primera orden
de `20261012120000` es `do $$ begin lock table public.join_attempts, public.members in access
exclusive mode; end $$`; el fichero tiene `do $` y bloquea solo `members`. Una migración aplicada
no se edita, así que se queda anotado aquí y en la skill `supabase-data`.

#### Ensayo de la B (2026-11-17)

Alejandro la aplicó a `lista-compra-ensayo` (`dmbghwxsjjcxzbjblbzi`) con `db push --remote`, sin
errores. Contra el ensayo, `rls-isolation-test.mjs` dio 111/111 y `realtime-check.mjs` 18/18. De
vuelta al real, `migration list --remote` deja `20261103120000` como la única pendiente.

El CLI que trae `npx` sin versión fijada es ya la 3.2.0, y en ella `db push`, `migration list` y
`gen types` apuntan a una base local por defecto: el proyecto enlazado se pide con `--remote`, que
sustituye a `--linked`. El primer `db push` falló por eso contra `127.0.0.1:54322`, sin aplicar nada.
Las órdenes de `CLAUDE.md`, de la skill `aplicar-migracion` y de la guía de ensayo siguen con
`--linked`; queda para el cierre decidir si se fija la versión del CLI o se cambian las órdenes.
Se decidió el mismo día, más abajo («El CLI de Supabase se queda sin fijar»).

#### La B en el real (2026-11-17)

Antes del push, Alejandro se puso PIN en «Casa Alejes» entrando como `Alejandro` desde el POCO con
el código de la lista: era la única lista viva y su único admin no tenía PIN. Su fila salió `set` en
la consulta de solo lectura. Al hacerlo se vio que la cabecera de la lista, con la letra al 115 %,
deja el selector de listas en 19 px de ancho a la izquierda de «Modo Compra»: no se ve, pero
responde si se toca ahí. Es el fallo de la cabecera del apartado 13, que arregla el T-16.3.

Alejandro aplicó la B con `npx supabase db push --remote` contra `TODO-COlaborativo`. Comprobado
después por la sesión:

| Comprobación | Resultado |
| --- | --- |
| `migration list --remote` | `20261103120000` aplicada, ninguna pendiente |
| `test:rls` contra el real | 111/111 |
| `test:realtime` contra el real | 18/18 |
| `gen types typescript --remote` | idéntico al `db.types.ts` del repo: la B no cambia firmas |
| PIN expuestos | 1, el temporal sin usar que la B marca |
| Temporales sin marcar | 0 |
| Firmas de `join_community` y `reset_member_pin` | una de cada una |
| `generate_join_code()` y `join_code_lifetime()` para `authenticated` y `anon` | sin `execute` |
| `join_community`, `reset_member_pin` y `rotate_join_code` para `authenticated` | con `execute` |

El PIN expuesto de `DiagTest` en «Casa Alejes», una fila con sesión, lo borró la B como estaba
previsto: ahora sale sin PIN y su dueño ve «Ponte un PIN».

#### c5 con la B aplicada (2026-11-17)

En el POCO, con `v1.3.1 · 01a1a227`, letra al 115 % y modo oscuro. La lista de prueba «Prueba c5»
la montó la sesión contra el real con dos sesiones anónimas y la publishable key: «Admin» la crea
con PIN, Bea entra con el suyo y Admin se lo restablece. Bea entra desde el POCO con el código
`4S5-RS8N` y el temporal.

| Tramo | Qué se hace | Resultado |
| --- | --- | --- |
| c5 | Bea entra con el temporal | Entra y sale la tarjeta «Cambia tu PIN. Otra persona ha podido verlo; ponte uno que solo sepas tú», con «Cambiar mi PIN» y «Ahora no» |
| c5b | Bea cambia el temporal 5302 por 8642 desde «Cambiar mi PIN» | Guarda y, al volver a la lista, la tarjeta ya no está. Lo recorrió Alejandro a mano |
| c5c | Cerrar la app del todo y abrirla | No comprobado. Alejandro lo da por bueno |

Lo que arregla la B se ve sin tocar el cliente, como preveía ADR-0029. La tarjeta queda por debajo
del campo de añadir y de un hueco vacío de casi una pantalla, así que sin hacer scroll no se ve:
mismo fallo de la cabecera y del orden de la pantalla de lista que recoge el T-16.3 y el T-16.4.

El tramo c5b lo hizo Alejandro a mano porque adb dejó de ver el POCO: primero `offline` y después
nada, con Windows viendo la interfaz ADB con WinUSB. Sin adb no hay capturas del c5b, ni
`inspect:screen` de la pantalla del PIN, ni los flujos de Maestro `pin-unirse` y `pin-cambiar` en
este incremento.

El c5c se queda sin recorrer porque la app no tiene un botón para salir. Para cerrarla del todo hay
que abrir las apps recientes y deslizarla fuera. Lo que se espera es que la tarjeta no vuelva,
porque sale de `my_member_pin_state` en el servidor y `store_member_pin` guarda el PIN nuevo con
`exposed = false`. `test:rls` lo comprueba en el servidor: Inés cambia el temporal dando el
temporal como actual y su estado pasa de `exposed` a `set`.

El POCO se queda con Bea dentro de «Prueba c5», que es solo de prueba, con el PIN 8642.

#### Revisión de tests (2026-11-17)

`pr-test-analyzer` pasó sobre el árbol del incremento. Lo que se arregló en el mismo cambio:

- Qué estados piden el PIN actual lo decidía `PinScreen` con `!== 'none'`. Pasa a
  `needsCurrentPin` en `domain/pin-form.ts`, con su test de los tres estados. Si alguien lo
  cambiara a `=== 'set'`, quien entró con un temporal no podría cambiarlo nunca: el servidor pide
  el temporal como actual.
- `useJoinCommunity` no invalidaba `myPinStateKey`. Quien volvía a su fila sin PIN desde «Unirse» y
  se ponía uno seguía viendo «Ponte un PIN» hasta 30 s. Ahora la invalida al entrar.
- `test:rls` pasa de 111 a 113: que una lista creada sin PIN da `none`, y que un admin restablece
  el PIN de una fila sin PIN con dueño y este vuelve con el temporal, que sale `exposed`. Es la
  salida de las filas que la B deja sin poder reclamar, y la única que crea el secreto en vez de
  sustituirlo. 113/113 contra el real.
- Lo que la B hizo con los datos ya existentes no lo comprobaba nada fijo. Consulta de solo lectura
  con la secret key, el mismo día del push, sobre miembros activos:


| Proyecto | Secretos activos | Expuestos con sesión | Temporales sin marcar |
| --- | --- | --- | --- |
| real | 39 | 0 | 0 |
| ensayo | 28 | 0 | 0 |

La consulta queda en `docs/guias/ensayar-una-migracion.md`, apartado «Si la migración mueve datos».
Con todo esto, Jest da 81 suites y 597 tests; lint y typecheck, igual que antes.

Lo que se apuntó en el ROADMAP, «Lo que se arrastra»: la regla de cerrar el aviso vive en
`use-pin-reminder.ts` sin test, los fallos contra una fila sin PIN que cuentan contra la sesión y
la invalidación del código en `use-remove-member.ts`.

#### El CLI de Supabase se queda sin fijar (2026-11-17)

Alejandro dejó la decisión en manos de la sesión. Las órdenes vigentes pasan a `--remote`: las de
`CLAUDE.md`, las skills `aplicar-migracion` y `supabase-data`, las guías `configurar-supabase.md`,
`despliegue.md` y `ensayar-una-migracion.md`, el mensaje de `proteger-intocables.mjs` y su caso en
`test-hooks.mjs`. Los diarios de fases anteriores, la auditoría y el traspaso se quedan con
`--linked`, porque cuentan lo que se ejecutó entonces.

Lo que se comprobó con el CLI 3.2.0: `migration list --linked` sigue yendo al proyecto enlazado,
con el aviso «--linked is deprecated and will be removed in v4». Lo que falló en el primer
`db push` de la B no fue `--linked`, sino la orden sin bandera, que en la v3 va a la base local.

Lo descartado:

- **Fijar el CLI como `devDependency`** (el paquete `supabase` de npm, MIT). Su `postinstall`
  descarga el binario, y EAS lo haría en cada `npm ci` de un build que no lo usa.
- **Fijarlo en cada orden** con `npx supabase@3.2.0`. Funciona, pero cada subida obliga a cambiar
  la versión en todos los documentos, y lo normal es que se quede atrás.

A cambio, el CLI que trae `npx` puede cambiar de versión mayor sin avisar. En la v3 eso salió bien
por casualidad: sin bandera, la orden fue a una base local inexistente y no aplicó nada. Cuando
salga la v4, antes del primer `db push` se leen sus notas de versión.

## 16. Updates por aire, cola offline y sesión perdida (2026-12-26)

Prompt: [`T-15-5-updates-y-version.md`](../plan/prompts/lanzados/T-15-5-updates-y-version.md),
incremento 5. No cabía en una sesión y Alejandro aprobó partirlo. Esta es la 5a: la cola, los updates,
el pie y la sesión perdida. La 5b lleva la versión mínima (tabla `app_releases`, aviso y bloqueo) y el
ADR-0032 de `runtimeVersion` por fingerprint.

### Qué se hizo

- **La cola offline ya no se pierde al cambiar de update.** Vive en `mutation-queue-v1`, aparte de
  `query-cache`, sin `buster` ni caducidad, y rescata lo que quedara en la caché vieja
  ([ADR-0033](../adr/ADR-0033-cola-offline-en-su-propia-clave.md)). El test falló antes del arreglo.
- **La app se entera de los updates.** `src/shared/lib/updates.ts` comprueba al volver a primer plano,
  con 30 minutos de mínimo; en frío ya lo hacía la parte nativa. Sin red no avisa ni gasta los 30
  minutos.
- **La franja «Actualización de la app lista»** en Lista, Gastos y la bienvenida, con «Reiniciar» y
  «Ahora no».
  «Reiniciar» espera hasta 10 s a las escrituras en vuelo y a los borrados con «Deshacer» abierto.
- **El pie distingue cuatro orígenes**: desarrollo, bundle del APK, update y arranque de emergencia. La
  pulsación larga enseña canal y runtime. El arranque de emergencia va también a observability.
- **La sesión perdida se nota.** Si la sesión anónima cambia y la lista activa ya no está entre las de la
  persona, sale un aviso a observability sin nombre, PIN ni código, y la bienvenida ofrece «Volver a esa
  lista», que abre Unirse con el código y el nombre puestos.
- **El error de `members.selectMine` ya no lleva el nombre de la persona.** Salía si una pertenencia
  llegaba sin su lista, y con Sentry encendido se habría ido del móvil. Venía apuntado de la fase 16.

### Decisiones sobre la marcha

- **Lo que se guarda para volver son el nombre de la lista, el código y el nombre de la persona, 30
  días.** El PIN no. Se borra al volver, al entrar en otra lista o al descartar. El código caduca a los 7
  días, y la tarjeta ya dice que entonces hay que pedir otro.
- **La tarjeta no sale si un admin quitó a la persona**, solo si cambió la sesión. Ofrecer «volver» a
  quien han echado sería mentirle.
- **Sin franja en el modo supermercado**, para no cortar una compra.
- **`items` y `expenses` exponen si tienen borrados esperando el «Deshacer»**, y `_layout.tsx` los
  registra en `updates.ts`. Así `shared/` no importa de ninguna feature.

### Lo que encontraron las revisiones

`architecture-guard` encontró un fallo grave, arreglado: una cola con otro formato se borraba en la primera
escritura. Ahora lo que no se entiende se queda en disco (ADR-0033, punto 5), con tests para cada caso.
Lo demás:

- **Los cambios en cola se gastan si la sesión anónima cambió.** Es anterior a este incremento y está
  apuntado en el ROADMAP, en «Lo que se arrastra».
- **Volver a un bundle anterior deja la cola aparcada**, no perdida. Lo cuenta el ADR.
- **La tarjeta de la lista perdida se borra al entrar en cualquier lista y al descartarla, sin
  «Deshacer».** Es lo aprobado y se queda así.

`revisor-interfaz` dio cinco hallazgos, arreglados: sin red ya no se ofrece «Reiniciar», que dejaba la
lista en blanco; el texto nombra la app, para que no se lea como los datos de la lista; la tarjeta dice
qué hacer a quien no tenía PIN; los botones de la franja se separan 8 dp o más; y el motivo de no
reiniciar va en una segunda línea, sin tapar el título. Queda sin arreglar que un arranque en frío sin
red con un update recién bajado también deja la lista en blanco: ya pasaba, y lo cuenta el ADR-0033.

`silent-failure-hunter` y `pr-test-analyzer` no estaban disponibles. La sesión que escribió el código
repasó a mano los `catch` de la cola y de los updates, así que esa revisión no es independiente.

### Verificación

Con el código final, el 2026-12-26: Jest con 118 suites y 827 tests, 92,03 % de líneas; typecheck
limpio; lint con 0 errores y 7 avisos. `test:rls` 113/113 contra el real. `test:realtime` no se ha corrido: el incremento no toca canales.

**En `agora-movil`, con el bundle puesto a mano antes de publicarlo** (APK 1.3.1; el pie enseña el id
del update viejo, así que no prueba la versión):

| Paso | Qué se vio |
| --- | --- |
| Añadir «ColaVieja5a» sin red con el update `01a2af14`, cerrar, poner el bundle nuevo y cambiar el `buster` guardado, como hace un update | La cola pasa a `mutation-queue-v1` con su artículo |
| Abrir sin red | La lista sale en blanco, con «Sin conexión y todavía no hay ninguna lista guardada en este móvil». Es lo que cuenta el ADR-0033 |
| Recuperar la red | «ColaVieja5a» está en la lista que manda el servidor, una sola vez, y la cola queda en `[]` |
| Borrar solo la sesión anónima y abrir | La bienvenida enseña la tarjeta de «E2E T165». `inspect:screen` sin marcas. Al 200 % y en oscuro no se corta nada |
| «Volver a esa lista» | Unirse con el código y el nombre puestos y el PIN vacío |
| «Descartar» | La tarjeta se va y no queda nada guardado |

La lista de prueba «E2E T165» se queda con el artículo «ColaVieja5a», y la prueba de la sesión dejó un
usuario anónimo sin lista en la base real.

**Con updates de verdad**, publicados por Alejandro el 2026-12-26 en `preview`, runtime 1.3.1:
`01a2b212` y `01a2b219`, con el mismo código. APK 1.3.1 en `agora-movil`:

| Paso | Qué se vio |
| --- | --- |
| Abrir dos veces tras el primer `eas update` | Se descarga en la primera y entra en la segunda. Pie `v1.3.1 · 01a2b212` |
| Pulsación larga en el pie | «canal preview · runtime 1.3.1» |
| Publicar el segundo con la app en segundo plano y volver | La franja sale sin cerrar la app (mismo proceso). Está en Lista y Gastos y no en el modo supermercado |
| `inspect:screen` con la franja, en claro y en oscuro al 200 % | Ningún pulsable por debajo de 48 dp ni texto aplastado. Las separaciones de menos de 8 dp que marca son de las filas y de las pestañas |
| Borrar un artículo y tocar «Reiniciar» con «Deshacer» abierto | «Reiniciando…», espera, y arranca en `01a2b219` sin el artículo |
| «Ahora no» | La franja se va y no vuelve al salir y entrar |
| Añadir «ColaNueva5a» sin red en `01a2b212`, cerrar y abrir sin red en `01a2b219` | Un cambio en la cola antes y después del update. Al volver la red, cola vacía y el artículo una sola vez en el servidor |
| `camino-feliz` y `cola-offline` de Maestro sobre `01a2b219` | Los dos enteros, y la cola en `[]` al acabar |

Para repetir la prueba sin publicar otro update se quitó del `updates.db` del emulador la fila de
`01a2b219`: la app arranca en el anterior y vuelve a descargarlo.

**Cada test clave se vio en rojo.** Se rompieron trece líneas a propósito y las trece las cazó su test:
la foto de la lista fuera de la cola, los 30 minutos, la franja sin red, olvidar la lista perdida al
entrar en otra, distinguir sesión perdida de expulsión, el nombre fuera del error, los 30 días, el
arranque de emergencia, las lecturas de otro update, la espera del «Deshacer», el cambio de usuario, lo
que esta versión no entiende y guardar la cola antes de reiniciar. Lo hizo la sesión que escribió el
código, porque `pr-test-analyzer` no estaba.

**No comprobado**: entrar con el PIN desde la tarjeta de la lista perdida, TalkBack en la franja y en la
tarjeta, la franja en la bienvenida, un arranque de emergencia de verdad y un segundo móvil a la vez.

Quedan en la base real dos listas más, «E2E Maestro» y «E2E Offline». Las enseña `npm run test-lists`.

### Cómo probarlo a mano

1. Con el pie en el último update, deja la app en segundo plano y publica otro.
2. Pasados 30 minutos desde la última comprobación, vuelve a la app. Sale «Actualización de la app lista».
3. Pon el modo avión: la franja se va. Añade un artículo, quita el modo avión y toca «Reiniciar».
4. El pie enseña el id nuevo y el artículo está una sola vez.
