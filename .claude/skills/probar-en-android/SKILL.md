---
name: probar-en-android
description: Prepara y recorre la prueba de un cambio en el emulador de Android, con el APK de preview, un update por aire o el development build. Úsala al escribir el guion «Cómo probarlo a mano» de un incremento, antes de dar por terminado un cambio que se ve en pantalla, al cerrar un paquete, o cuando algo funciona en Jest y no en la app.
---

# Probar en el emulador de Android

Android manda (`CLAUDE.md`, «Plataforma»). Un incremento no está terminado porque compile:
está terminado cuando se ha visto en marcha. Desde el 2026-12-24 eso es el emulador `agora-movil`, que
sustituye al POCO por decisión de Alejandro, y lo recorre la sesión. Lo que no pueda ver, lo deja en un guion exacto y lee bien
lo que Alejandro cuenta que ve.

## Antes de probar

1. **Qué binario lleva el cambio.** Solo JS: update por aire sobre la runtime de `app.json`. Algo
   nativo: build nuevo con la skill `publicar-version`. Para desarrollo, `npx expo start` con el
   development build (`expo-dev-client` está instalado).
2. **Qué versión tiene el emulador.** El pie de la pantalla de lista dice `v<version> · base` o
   `v<version> · <id del update>`; `base (recuperada)` es que un update no arrancó, y `desarrollo`, que
   corre con Metro. Se comprueba antes del primer paso del guion; un fallo con la
   versión equivocada no es un fallo.
3. **Dos emuladores**, `agora-movil` y `agora-tableta`, si el cambio toca Realtime, presencia, notificaciones o la cola offline. Un cambio
   de sincronización probado en un solo cliente no está probado.

El emulador no recibe push (`Device.isDevice` es `false`) ni enseña lo propio de un fabricante. Lo
primero se cubre con los tests y simulando el toque de la notificación; lo segundo se apunta como «no
comprobado». Las dos cosas, y cómo ver un bundle antes de publicarlo, en
`docs/guias/e2e-con-maestro.md`.

## El guion

Pasos numerados, cada uno con lo que se hace y lo que se tiene que ver. Siempre entran:

- el camino principal del cambio con datos reales de una lista de prueba, nunca de una lista de
  otra persona
- **sin red**: modo avión, el cambio, cerrar la app del todo, abrirla, quitar el modo avión. Nada se
  duplica y nada se pierde (ADR-0009, ADR-0010)
- **el botón atrás del sistema** en cada pantalla nueva, y en los diálogos. Retroceso predictivo
  apagado a propósito (`predictiveBackGestureEnabled: false` en `app.json`)
- **TalkBack**: cada control nuevo se anuncia con su nombre y su papel. El procedimiento está en
  `docs/guias/prueba-de-cierre-en-dispositivo.md`, apartado 4
- **tamaño de fuente del sistema al máximo** y **modo oscuro**
- **área táctil**: Android recomienda 48 × 48 dp con 8 dp de separación; Accessibility Scanner de
  Google lo mide en el propio móvil. `CLAUDE.md` pide lo mismo desde P-02 (2026-11-02)

## Primero lo prueba la sesión, por `adb` y Maestro

La sesión recorre el guion ella sola antes de pasarle nada a Alejandro. El montaje (herramientas en
`~/tools`, los dos emuladores) está en `docs/guias/e2e-con-maestro.md`.

1. `adb devices`. Si no sale `emulator-5554`, se arranca `agora-movil` con la orden de la guía. Con más
   de un Android conectado, todas las órdenes llevan `-s emulator-5554`.
2. `adb shell dumpsys package com.alejandrohernandez.listacompra | grep versionName` y una captura
   del pie de la lista. **Si la versión no es la del incremento, se para**: lo que se pruebe ahí no
   vale. Un update solo llega a un APK de su misma `version`, y se aplica en la segunda
   apertura o con «Reiniciar» en la franja.
3. Otra versión se pone con `adb install -r <apk>`. Nunca `adb uninstall` ni desinstalar a mano:
   borra los datos, y el hook lo deniega.
4. El flujo de `.maestro/` del incremento, o uno nuevo con su etiqueta. En el emulador `clearState` no
   necesita permiso; borra también el update descargado, y la guía dice cómo seguir con él.
5. Capturas con `adb exec-out screencap -p` al scratchpad, y mirarlas. Un paso sin captura o sin
   aserción de Maestro es «no comprobado».
6. Sin red, con `adb shell cmd connectivity airplane-mode enable` y `disable`.
7. **Cada pantalla que toque el cambio, medida** con la pantalla delante (desde el T-16.1), desde
   Git Bash:

   ```bash
   npm run inspect:screen -- --label <pantalla>-<variante> --out ~/tools/capturas/<aaaa-mm>/<variante>
   ```

   Saca el árbol de uiautomator y los textos que uiautomator deja fuera (en logcat, etiqueta
   `AccessibilityNodeInfoDumper`), y marca pulsables por debajo de 48 dp (y aparte los de 44),
   separaciones de menos de 8 dp, pulsables sin nombre, repetidos, pisados o fuera de pantalla, y
   textos aplastados o cortados. Deja `.xml`, `.log`, `.png`, `.json` y `.txt`. Sale con 0 si no
   marca nada, con 2 si marca y con 1 si no pudo medir. Las variantes son claro y oscuro, y letra
   al 100, 115 y 200 %, con `adb shell settings put system font_scale <n>` y
   `adb shell cmd uimode night yes|no`. Antes se apuntan los ajustes del emulador
   (`settings get system font_scale`, `cmd uimode night`) y al terminar se dejan como estaban.
   Para ir a una pantalla, `adb shell am force-stop` y el enlace `listacompra://<ruta>` con
   `am start -W`: con la app caliente el enlace la deja en «Preparando la app». La primera foto está en
   `docs/diseno/estado-de-partida.md`.
8. Al terminar, los ajustes como estaban, las listas creadas apuntadas en el diario y el emulador
   apagado (`adb -s emulator-5554 emu kill`) si lo arrancó la sesión.

Nunca `maestro cloud`, que es de pago (regla 3). Lo que no ve Maestro sigue en el guion a mano:
TalkBack, letra al máximo, modo oscuro y si algo se lee bien.

## Lo que se automatiza

Lo que se repite en cada fase (crear lista, añadir, marcar, borrar con deshacer, cola offline) está en
`.maestro/`: `npm run test:e2e`, con el CLI de Maestro, `adb` y el APK instalado. No funciona con
Expo Go. Maestro busca un `testID` como `id` y un texto o `accessibilityLabel` como `text`; un
cambio de un texto de `es.json` rompe el flujo que lo cita literal. Detalle y por qué unos selectores
son `id` y otros texto en `docs/guias/e2e-con-maestro.md`. Cada ejecución deja una lista real en
Supabase.

## Al terminar

El resultado, paso por paso, en `docs/phases/fase-N.md`: qué versión se probó, en qué emulador, qué
pasó y qué no. Un paso no recorrido es «no comprobado», no «correcto».

## Fuentes

- Android, área táctil: https://developer.android.com/guide/topics/ui/accessibility/apps y
  https://support.google.com/accessibility/android/answer/7101858 (consultadas el 2026-10-31)
- Maestro con React Native: https://docs.maestro.dev/get-started/supported-platform/react-native
  (2026-10-31)
- Runtime de EAS Update: https://docs.expo.dev/eas-update/runtime-versions/ (2026-10-31)
