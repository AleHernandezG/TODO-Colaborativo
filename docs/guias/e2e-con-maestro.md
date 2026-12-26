# Ejecutar los E2E con Maestro

Los tests de Jest cubren dominio y repositorios, que es donde está la lógica. Lo que no cubren
es que la app **funcione de verdad**: que el botón esté donde se puede pulsar, que la lista se
repinte, que un cambio hecho sin cobertura llegue al servidor al volver la red. Para eso están
los cuatro flujos de `.maestro/`.

No sustituyen a la prueba a mano de cada fase. La sustituyen para lo aburrido: el camino que se
recorre igual cada vez y que nadie vuelve a probar entero después de la tercera semana.

## Qué prueban

| Flujo | Recorre |
|---|---|
| `camino-feliz.yaml` | Crear lista → añadir artículo → subir la cantidad a 2 en su diálogo → marcar comprado y volver a pendiente → borrar y deshacer → borrar de verdad → refrescar para confirmar que el servidor está de acuerdo |
| `cola-offline.yaml` | Crear lista → modo avión → añadir artículo y ver su marca de pendiente → pasar por Gastos → cerrar y reabrir la app sin red → recuperar red → confirmar contra el servidor que el artículo encolado llegó |
| `pin-unirse.yaml` | Crear lista como Ana con PIN → copiar el código → borrar datos y unirse como Bea → borrar datos y volver a entrar como Ana con su PIN y comprobar en Miembros que no hay una Ana2 → borrar datos y probar un PIN equivocado → botón atrás. Etiqueta `pin` |
| `pin-cambiar.yaml` | Crear lista como Ana → cambiar el PIN en «Tu PIN» (primero con el actual mal) → entrar con el viejo y con el nuevo → unirse como Bea → Ana restablece el PIN de Bea, atrás no cierra el diálogo y «Hecho» sí → Bea entra con el temporal y ve «Cambia tu PIN». Etiqueta `pin` |

Los cuatro pasaron enteros, cada uno en una sola ejecución, en el emulador el 2026-12-25 con el update
`01a2af14` (`fase-16.md`, apartado 3). El último paso de `pin-cambiar.yaml`, ver la tarjeta «Cambia tu
PIN», pide la migración B, aplicada el 2026-11-17.

`cola-offline.yaml` es la comprobación automatizada de lo que hace la Fase 4. Va etiquetado como
`offline` y `config.yaml` lo excluye de la tanda por defecto, porque toca el modo avión del
dispositivo y eso no siempre se puede en cualquier Android (ver más abajo).

Unirse con código ya no necesita un segundo móvil: `pin-unirse.yaml` borra los datos de la app
entre pasos (`clearState`) y cada vez entra una sesión anónima nueva, que para el servidor es otra
persona. Fuera quedan a propósito las fotos (el
selector del sistema no es la app y automatizarlo es pelearse con permisos y con la galería), y
Realtime entre dos móviles, que se mira con los dos emuladores a la vez.

## Lo que hace falta

**El CLI de Maestro.** No es una dependencia de npm, se instala aparte y no está en
`package.json`:

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

En Windows va por WSL o por Git Bash con Java instalado; Maestro corre sobre la JVM. Comprueba
que responde con `maestro -v`.

**El emulador `agora-movil` arrancado**, montado como dice el apartado «El emulador». `adb devices`
tiene que listarlo como `emulator-5554`.

**La app instalada como APK o development build.** Los flujos declaran
`appId: com.alejandrohernandez.listacompra`, que es el paquete de nuestra app. **Con Expo Go no
funcionan**: ahí el paquete es `host.exp.exponent` y el flujo tendría que navegar primero por la
interfaz de Expo Go para abrir el proyecto, que cambia entre versiones y no es lo que queremos
probar. Usa el APK de `eas build --profile preview`.

## Ejecutar

```bash
npm run test:e2e                        # camino feliz y los dos del PIN
maestro test .maestro/cola-offline.yaml # el de modo avión, aparte
maestro studio                          # inspector: qué ve Maestro en la pantalla actual
```

`maestro studio` es lo que se usa cuando un selector no encuentra nada: enseña el árbol de vistas
tal y como lo lee Maestro, con el texto y el id de cada elemento.

## El emulador

Desde el 2026-12-24 es donde se prueba y se cierra un incremento, en vez del POCO, por decisión de
Alejandro. Lo que cambia respecto al móvil:

| Qué | En el emulador |
| --- | --- |
| Notificaciones push | No llegan: `Device.isDevice` es `false` (ADR-0020). El toque se simula, abajo |
| Lo propio de HyperOS o de un móvil físico | No se ve. Se apunta como «no comprobado» |
| `launchApp` y `clearState` | Funcionan sin riesgo para listas de verdad, pero `clearState` borra el update descargado (ver «Ver el código nuevo antes de publicarlo») |
| Ancho | 411 dp; el POCO tiene unos 392. Lo que vaya justo se mide también con `wm density 440` |
| Realtime y presencia | Con `agora-movil` y `agora-tableta` a la vez, cada uno con su `-s` |
| Interruptores de depuración | No hay nada que encender ni apagar |

Vive en `~/tools/android-sdk`, fuera del repo y del `PATH`. Las herramientas de línea de órdenes
24.0, el emulador y la imagen de Android 14, la del POCO, están puestos desde el 2026-12-24. Para
montarlo en otro PC, la descarga son unos 2 GB e **instalarlos es aceptar la licencia del SDK de
Android** (https://developer.android.com/studio/terms), así que lo lanza Alejandro:

```bash
export SDK="$(cygpath -w ~/tools/android-sdk)"
~/tools/android-sdk/cmdline-tools/latest/bin/android.exe --no-metrics --sdk="$SDK" sdk install emulator
~/tools/android-sdk/cmdline-tools/latest/bin/android.exe --no-metrics --sdk="$SDK" sdk install "system-images/android-34/google_apis/x86_64"
```

Google ha cambiado `sdkmanager` por `android sdk`; el viejo avisa y llama al nuevo. `--no-metrics`
evita que mande datos de uso.

Hay dos dispositivos: `agora-movil` (perfil `pixel_7`) y `agora-tableta` (perfil `pixel_tablet`). Se
crearon con `avdmanager.bat create avd -n <nombre> -k "system-images;android-34;google_apis;x86_64" -d <perfil>`.
Para arrancar uno, desde Git Bash:

```bash
export ANDROID_HOME="$(cygpath -w ~/tools/android-sdk)"
~/tools/android-sdk/emulator/emulator.exe -avd agora-movil -port 5554 -no-snapshot-save -no-metrics
~/tools/platform-tools/adb.exe -s emulator-5554 emu kill
```

La primera orden ocupa la terminal; la última lo apaga desde otra. Lo que hay que saber:

- «Cannot find AVD system path» significa que al SDK le faltan las carpetas `platforms` (vale vacía) y
  `platform-tools` (copia de `~/tools/platform-tools`). Sin ellas el emulador no lo reconoce.
- Viene en inglés y los flujos buscan textos en español. Los dos ya están en `es-ES`; en uno nuevo:
  `adb root` y `adb shell "setprop persist.sys.locale es-ES; stop; start"`.
- **Abrir la app ya crea un usuario anónimo en la base real**, aunque no se cree ninguna lista. Sin
  red no lo crea. `agora-tableta` está en modo avión por eso.
- Para ver la lista a tamaño de tableta sin otro usuario, en el móvil: `adb shell wm size 1600x2560` y
  `adb shell wm density 320`. Se deshace con `reset` en las dos.

El APK de `~/tools/apk/` trae `x86_64` y vale tal cual, pero **habla con el Supabase real**: cada
lista creada en el emulador es una lista de verdad. Con dos Android a la vez, `adb` pide
elegir con `-s emulator-5554` y Maestro con `--device emulator-5554`, delante de `test`; el hook deja pasar `pm clear` solo con ese destino.

### Ver el código nuevo antes de publicarlo

Un update lo publica Alejandro, pero el emulador tiene `root` y deja poner un bundle local en el sitio
del descargado. Sirve para probar solo JS sobre el mismo APK; que el update llega por aire se mira
después, con el pie.

```bash
npx expo export --platform android --output-dir <carpeta temporal>
export MSYS_NO_PATHCONV=1 A="$HOME/tools/platform-tools/adb.exe -s emulator-5554"
export X=/data/data/com.alejandrohernandez.listacompra/files/.expo-internal
$A root
$A shell ls -l $X
$A pull $X/<el fichero grande> original.hbc
$A push <carpeta temporal>/_expo/static/js/android/entry-<hash>.hbc $X/<el mismo nombre>
$A shell am force-stop com.alejandrohernandez.listacompra
```

El fichero tiene que quedar con el dueño de la app (`chown u0_a192:u0_a192`; el número sale de `ls -l`).
**El pie sigue enseñando el id del update viejo**, así que con esta vía no vale como prueba de versión:
se dice en el diario. Al terminar se devuelve `original.hbc`.

Antes de apagar el emulador, `$A shell sync`. Sin eso el fichero puede quedar a 0 bytes y la app arranca
con el bundle del APK sin avisar. Y antes de un `pm clear`, una copia: borra también la sesión anónima, y
con ella las listas de ese emulador.

`clearState` borra también ese bundle, y entonces el flujo prueba la versión que trae el APK. Para un
flujo con `clearState`, se parte por ahí en tramos con un `launchApp` normal. Antes de cada tramo,
`pm clear`, y se reponen `files/.expo-internal` y `databases/updates.db*` desde un `tar` guardado. El
código de invitación pasa de un tramo a otro con `-e CODE=...`. Con el update ya publicado no
hacen falta tramos, pero `clearState` también borra el update descargado y la primera apertura carga el
bundle del APK. Si el flujo solo lleva `clearState` al principio, se hace así:

1. `pm clear`, abrir la app, esperar a que `logcat` (etiqueta `dev.expo.updates`) nombre el id del update
   y `am force-stop`.
2. Correr una copia del YAML sin la línea `clearState: true` y con `- launchApp` sin los dos puntos.
3. Mirar el pie al acabar. Si no es el id del update, el flujo ha probado otra versión.

Los dos del PIN llevan varios `clearState`. Desde el T-16.6 se corren de una vez, sin tramos, reponiendo
el update a mitad del flujo:

1. Con el update recién descargado y la app cerrada, se guarda en el emulador, con `adb root`. El `tar`
   lleva solo el update, no la sesión:

   ```bash
   $A shell "cd /data/data/com.alejandrohernandez.listacompra && tar -cf /data/local/tmp/update.tar files/.expo-internal databases/updates.db*"
   ```

2. En el PC corre un servidor de Node en `127.0.0.1` que, a cada petición, lanza por `adb` `pm clear`, el
   `tar -xf` de ese fichero en la carpeta de la app y `restorecon -R files databases`. Tarda un segundo.
3. En una copia del YAML, cada `launchApp` con `clearState: true` se cambia por un `runScript` cuyo JS
   hace `http.get` a ese servidor y lanza un error si no contesta 200, seguido de `- launchApp` y de
   un `extendedWaitUntil` con el id del update en el pie. Así cada arranque comprueba la versión, y el
   código copiado con `copyTextFrom` no se pierde entre tramos.

El servidor y las copias son de usar y tirar: no están en el repo. `npm run test:e2e` corre los YAML tal
cual, así que prueba el bundle del APK.

### Volver a ofrecer un update ya descargado

Para ver otra vez la franja sin publicar nada, se quita la fila del update en el emulador, con `adb root`
y la app cerrada. `<id>` son los ocho caracteres del pie:

```bash
$A shell "sqlite3 /data/data/com.alejandrohernandez.listacompra/databases/updates.db \"delete from updates where lower(hex(id)) like '<id>%'\""
```

La app arranca en el update anterior y vuelve a descargar el quitado. Con la red cortada al abrir se ve
primero el anterior.

### Simular el toque de una notificación

```bash
$A shell "am start -n com.alejandrohernandez.listacompra/.MainActivity --es google.message_id prueba-1 --es title x --es message y --es body '{\"url\":\"/expenses\",\"communityId\":\"<uuid>\"}'"
```

Cada prueba lleva un `message_id` distinto. Prueba a dónde lleva el toque, no que la push llegue.

### Cortar solo el servidor

El modo avión prueba «sin red». Para «hay red y el servidor no contesta», con el uid de la app
(`dumpsys package <app> | grep userId`):

```bash
$A shell iptables -I OUTPUT -m owner --uid-owner <uid> -p tcp --dport 443 -j DROP
$A shell ip6tables -I OUTPUT -m owner --uid-owner <uid> -p tcp --dport 443 -j DROP
```

Se quita con las mismas órdenes y `-D` en vez de `-I`.

### TalkBack

`adb shell input tap` se salta TalkBack y `uiautomator dump` lo suspende mientras vuelca, así que con
ninguno de los dos se sabe qué lee. Lo que sí pasa por él es el ratón de la consola del emulador,
`adb -s emulator-5554 emu event mouse <x> <y> 0 <1|0>` (1 pulsa, 0 suelta). Al terminar se apaga y se
comprueba que `settings get secure enabled_accessibility_services` da `null`.

Para ver escrito lo que lee, con `adb root` se añaden `pref_tts_overlay` a `true` y `pref_log_level` a
`2` en `/data/user_de/0/com.google.android.marvin.talkback/shared_prefs/`, con TalkBack apagado y
guardando antes una copia. Sale en un recuadro abajo, que se ve en la captura, y en `logcat` con la
etiqueta `talkback`. La primera vez pide permiso para notificaciones y ese diálogo tapa la app: se cierra
con `input tap`.

### Una foto en la galería

```bash
$A push foto.jpg /sdcard/Pictures/prueba.jpg
$A shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/prueba.jpg
```

El selector del sistema no responde a los textos: se toca por coordenadas y después «CORTAR». Al
terminar se borra la foto.

## Deja basura en la base de datos

Cada ejecución crea una comunidad y un miembro reales en Supabase, porque los flujos hablan con
el backend de verdad. `launchApp: clearState: true` borra el estado del móvil, no el del
servidor, así que las listas se acumulan: `E2E Maestro`, `E2E Offline`, `E2E PIN` y
`E2E PIN cambiar`, una por ejecución de su flujo.

Para ver cuáles hay, con lo que lleva dentro cada una:

```bash
npm run test-lists
```

Sin más, es solo una vista previa. Reconoce los nombres exactos de los flujos (`E2E Maestro`,
`E2E Offline`, `E2E PIN`, `E2E PIN cambiar`) y las `rls-test-*` y `rt-test-*` de los tests, y
marca «conservar» en la `E2E PIN` más reciente.

Al final imprime la orden para borrar exactamente esas, con un código que sale de sus ids:
`npm run test-lists -- --delete <código>`, desde Git Bash. Si entretanto cambia el conjunto, el código
deja de valer y no borra nada. La lanza Alejandro y no tiene vuelta atrás.

No basta con borrar la fila de `communities` en el panel: `expenses` y `settlements` apuntan a
`members` con `on delete restrict`, y las fotos del almacenamiento no caen en cascada. La orden borra
pagos, gastos, la lista y sus fotos, en ese orden, y se para en el primer error. Después, los usuarios
que se quedan sin lista:

```bash
npm run users -- --delete-orphans
```

que se lleva los usuarios anónimos que se quedaron sin fila en `members`.

No se montó un proyecto de Supabase separado para tests porque duplicaría migraciones, claves y
mantenimiento para un flujo que se ejecuta a mano cada pocos días. Si algún día esto entra en CI,
esa decisión cambia y toca ADR.

## Por qué unos selectores son `id` y otros texto

Los flujos apuntan a los controles por su texto visible o por su `accessibilityLabel`, que en
Android es lo mismo para Maestro. Eso es deliberado: si un selector se rompe porque cambió una
etiqueta, casi siempre significa que también se rompió para quien use TalkBack.

La excepción son los campos de texto. `Input` pinta la etiqueta como un `<Text>` encima del
`TextInput` y le pone esa misma cadena como `accessibilityLabel`, así que hay dos elementos con
el texto «Tu nombre» y el primero es la etiqueta, que no enfoca nada. Un `tapOn` por texto tocaría
la etiqueta y el `inputText` siguiente se perdería. Por eso `Input` acepta un `testID` opcional y
los campos que los flujos escriben lo llevan:

| `testID` | Campo |
|---|---|
| `create-community-name` | Nombre de la lista, en crear |
| `create-community-username` | Tu nombre, en crear |
| `create-community-pin` | Tu PIN, en crear |
| `join-community-code` | Código de la lista, en unirse. Hay que tocarlo antes de escribir: la pantalla abre sin teclado desde el T-16.6 |
| `join-community-username` | Tu nombre, en unirse |
| `join-community-pin` | Tu PIN, en unirse |
| `add-item-name` | Añadir a la lista, en la pantalla de lista |
| `pin-current` | PIN actual, en Tu PIN |
| `pin-new` | PIN nuevo, en Tu PIN |
| `pin-repeat` | Repetir el PIN nuevo, en Tu PIN |

Otros dos no son campos: `pin-reminder`, la tarjeta «Cambia tu PIN» de la lista, y `temp-pin`, el PIN
temporal que enseña el diálogo de restablecer.

No hay `testID` en los botones y no hacen falta: `Button` pone la etiqueta como
`accessibilityLabel` del propio `Pressable`, así que el texto ya identifica al control que se
puede pulsar.

## Cuando falla

**Se queda esperando en «E2E Maestro, lista actual».** La creación de la lista es la única mutación
que no es optimista: espera al servidor porque el `join_code` lo genera él. Si el proyecto de
Supabase está pausado (plan Free), aquí es donde se nota.

**`cola-offline.yaml` no consigue poner el modo avión.** `setAirplaneMode` es solo de Android y
en algunas versiones el sistema no deja cambiarlo sin permisos de root. Si pasa, ese flujo no es
ejecutable en ese dispositivo: el guion manual de `docs/phases/fase-4.md` cubre lo mismo a mano.

**`cola-offline.yaml` no ve «Leche» tras reabrir la app.** El persistidor de la caché escribe con
un throttle de un segundo. Si el `stopApp` llega antes de esa escritura, no hay nada que
rehidratar. Es el primer sospechoso antes de tocar nada del código. Por eso el flujo pasa por Gastos y
vuelve a Lista antes de cerrar: sin ese rodeo falló el 2026-12-24, con el `stopApp` a 0,1 s del alta.

**Un `tapOn` no encuentra un texto que está claramente en pantalla.** Maestro compara con una
expresión regular contra la cadena completa, no por trozos. «Añadir» no encuentra «Añadir uno», y
es lo que queremos; pero si cambias un texto de `es.json` y el flujo lo tenía escrito entero, hay
que actualizar el flujo. Los textos de los flujos son copias literales de `es.json`.

## En Windows, sin tocar el `PATH`

Así está montado desde el 2026-11-02 en el ordenador de Alejandro. En otro ordenador se repite tal
cual. Todo es gratis y de fuentes oficiales; para quitarlo basta con borrar la carpeta.

| Pieza | De dónde | Versión probada | Licencia |
| --- | --- | --- | --- |
| `adb` (Android SDK Platform-Tools) | `https://dl.google.com/android/repository/platform-tools-latest-windows.zip` | 37.0.1 | Gratis; el paquete binario lleva los términos del SDK de Android y el código es Apache-2.0 |
| Maestro CLI | `https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip` | 2.12.1 | Apache-2.0 |
| Java | El que haya instalado, 17 o superior. Si no llega, Temurin 21 en zip: `https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk` | 23.0.1; 21.0.13 (Temurin) | GPLv2 con Classpath Exception, como todo OpenJDK. Fuera de la lista de la regla 3; aceptado por Alejandro el 2026-11-02 porque solo se ejecuta en local y no se distribuye ni se enlaza con la app |

Desde Git Bash:

```bash
T="$HOME/tools"; mkdir -p "$T/dl-pt" "$T/dl-maestro"
curl -sSL -o "$T/dl-pt/pt.zip" https://dl.google.com/android/repository/platform-tools-latest-windows.zip
unzip -q -o "$T/dl-pt/pt.zip" -d "$T"
curl -sSL -o "$T/dl-maestro/maestro.zip" https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip
unzip -q -o "$T/dl-maestro/maestro.zip" -d "$T"
"$T/platform-tools/adb.exe" version
"$T/maestro/bin/maestro.bat" --version
```

Maestro tiene que encontrar `adb` en el `PATH` de la orden que lo lanza, no en el del sistema:

```bash
export PATH="$HOME/tools/platform-tools:$PATH"
cmd //c "%USERPROFILE%\tools\maestro\bin\maestro.bat" test .maestro/pin-unirse.yaml
```

Si el Java del sistema es anterior al 17, el JDK va también en `~/tools` y se apunta en la misma
orden. El 2026-11-02, en el segundo ordenador del POCO, `java -version` decía `1.8.0_511`:

```bash
T="$HOME/tools"; mkdir -p "$T/dl-jdk"
curl -sSfL -o "$T/dl-jdk/jdk.zip" "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk"
unzip -Z1 "$T/dl-jdk/jdk.zip" | cut -d/ -f1 | sort -u    # una sola carpeta, jdk-21.0.x+y
unzip -q -o "$T/dl-jdk/jdk.zip" -d "$T" && mv "$T"/jdk-21.* "$T/jdk-21"

export JAVA_HOME="$(cygpath -w "$T/jdk-21")"
export PATH="$T/jdk-21/bin:$T/platform-tools:$PATH"
cmd //c "%USERPROFILE%\tools\maestro\bin\maestro.bat" --version
```

Con `MSYS_NO_PATHCONV=1` puesto (lo pide el apartado del bundle local), `cmd //c` no funciona: llega
como `//c` y no lanza nada. `unset MSYS_NO_PATHCONV` antes de llamar a Maestro.

`maestro --version` pinta una línea de interrogaciones antes del número: es el banner en una consola
sin UTF-8 y no afecta a nada.

`npm run test:e2e` llama a `maestro` a secas y solo funciona si está en el `PATH`. **Nunca `maestro
cloud`**: es el servicio de pago de Maestro y el hook `bloquear-escrituras-git.mjs` lo deniega.

## Un móvil físico con HyperOS: el POCO F5

Ya no se usa para cerrar incrementos (2026-12-24). Se queda por si hay que mirar algo que el emulador
no enseña, como una push de verdad.

El de Alejandro es un POCO F5 (`23049PCD8G`, `marble_eea`), Android 14, HyperOS `OS1.0.19.0`. Xiaomi
pide tres interruptores en Ajustes → Ajustes adicionales → Opciones de desarrollador. Las opciones
aparecen tras pulsar siete veces «Versión de HyperOS» en Ajustes → Sobre el teléfono.

| Interruptor | Para qué | Sin él |
| --- | --- | --- |
| Depuración USB | Que `adb` vea el móvil | `adb devices` no lo lista |
| Instalar vía USB | `adb install`, que usa Maestro para poner sus dos apps de control y nosotros para cambiar de APK | Maestro falla con `DeviceServerDiedException ... during 'deviceInfo'` y no aparece ningún paquete `dev.mobile.maestro` |
| Depuración USB (ajustes de seguridad) | Que un programa pueda tocar la pantalla | Los `tapOn` no hacen nada o dan `INJECT_EVENTS` |

Los dos últimos piden la cuenta Xiaomi iniciada. Tras activar el de seguridad hay que reiniciar. La
primera vez que se conecta un ordenador sale «¿Permitir depuración USB?» con su huella RSA: hasta
aceptarlo, `adb devices` dice `unauthorized`.

Lo que se vio el 2026-11-02: con solo «Depuración USB», `adb` funcionó (versión instalada, capturas,
abrir la app) y Maestro no arrancó, sin llegar a instalar sus apps. Es el síntoma de que falta
«Instalar vía USB». `adb install` daba `INSTALL_FAILED_USER_RESTRICTED`. Los dos interruptores de
Xiaomi se pueden consultar sin mirar el móvil:

```bash
adb shell getprop persist.security.adbinstall   # 1 = Instalar vía USB
adb shell getprop persist.security.adbinput     # 1 = Depuración USB (ajustes de seguridad)
```

### Lo que HyperOS no deja hacer a Maestro

- `launchApp` no abre la app. HyperOS lo bloquea (`MIUILOG- Permission Denied Activity` en
  `logcat`), y dar permisos al driver con `appops` no lo arregla. En el POCO, el flujo se parte en
  tramos sin `launchApp`. Antes de cada tramo se hace por `adb` lo que hacía `launchApp clearState`:

  ```bash
  adb shell pm clear com.alejandrohernandez.listacompra
  adb shell pm grant com.alejandrohernandez.listacompra android.permission.POST_NOTIFICATIONS
  adb shell monkey -p com.alejandrohernandez.listacompra -c android.intent.category.LAUNCHER 1
  ```

  Sin el `pm grant`, el diálogo del permiso de notificaciones tapa la app, porque quien lo
  concedía era `launchApp`. El código de invitación pasa de un tramo a otro con `-e JOIN_CODE=...`,
  **con su guion** (`P23-JPMY`): sin él, Maestro pierde letras al escribirlo.
- `pm clear` borra también el update descargado. La primera apertura arranca la base y descarga; hay
  que forzar la parada y abrir otra vez para que el pie vuelva a enseñar el id del update. Sin eso,
  el tramo prueba la versión equivocada.
- El driver de Maestro se instala en cada ejecución y se desinstala al terminar. HyperOS
  rechaza esa instalación muchas veces aunque «Instalar vía USB» esté a 1: 13 de 18 intentos el
  2026-11-02, con `INSTALL_FAILED_USER_RESTRICTED` o `DeviceServerDiedException ... during
  'deviceInfo'`. Se reintenta hasta que entra; el `adb install -r` del APK de la app no falló ninguna
  vez.

### Trampas de Git Bash

- `adb shell uiautomator dump /sdcard/ui.xml` necesita `MSYS_NO_PATHCONV=1` delante, porque Git Bash
  convierte `/sdcard/...` en una ruta de Windows.
- Esa misma variable rompe `cmd //c maestro.bat`: `cmd` recibe `//c` tal cual, abre su consola, sale
  con código 0 y Maestro no se ejecuta. Parece un pase y no lo es. En la orden de Maestro, nunca, y
  un resultado se da por bueno solo si el log trae los pasos `COMPLETED`.

## Es seguro para el móvil

- Ningún ordenador manda órdenes por `adb` sin que alguien desbloquee el móvil y acepte su clave
  RSA. Lo dice la documentación de Android: https://developer.android.com/tools/adb
- No se desbloquea el bootloader, no hay root y no se pierde la garantía. Son ajustes de las opciones
  de desarrollador y se apagan igual que se encienden.
- El riesgo real es el interruptor de seguridad: mientras está encendido, un ordenador autorizado
  puede tocar la pantalla. **Al acabar cada tanda de pruebas se apagan los tres**, y en un ordenador
  que no es de confianza, «Revocar autorizaciones de depuración USB».
- **`clearState` borra los datos de la app en ese móvil**: la sesión, la caché y las listas en las
  que estaba. En el POCO se aceptó porque la lista que tenía era de prueba. En un móvil con listas de
  verdad, primero hay que saber el PIN de cada una.
- `adb uninstall` también borra los datos y el hook lo deniega. Para cambiar de versión se usa
  `adb install -r`, que conserva los datos si el APK lleva la misma firma. EAS firma los builds del
  proyecto con la misma clave; si no cuadrase, Android rechaza la instalación sin tocar nada.

Fuentes, consultadas el 2026-11-02: la de Android de arriba; el FAQ de scrcpy sobre «USB debugging
(Security settings)» y el reinicio (https://github.com/Genymobile/scrcpy/blob/master/FAQ.md); AirDroid
y GameBench sobre la cuenta Xiaomi (https://help.airdroid.com/hc/articles/360045329413,
https://docs.gamebench.net/docs/studio-pro-desktop/troubleshooting/xiaomi/). Xiaomi no tiene una
página oficial que lo cuente.

## Qué versión tiene el móvil, y por qué un update «no llega»

Antes de creer cualquier resultado:

```bash
adb shell dumpsys package com.alejandrohernandez.listacompra | grep -E "versionName|lastUpdateTime"
adb exec-out screencap -p > captura.png      # el pie de la lista: v<version> · base o · <id>
```

El pie también puede decir `· base (recuperada)`, si un update no arrancó y se volvió al bundle del APK, o
`· desarrollo`, con Metro. Ninguno de los dos vale para probar un update.

Un update por aire solo llega a un APK con la misma `version` (`runtimeVersion` con la política
`appVersion`). El 2026-11-02 el POCO tenía la **1.2.0 `base`**, instalada el 4 de agosto, y por eso
nunca recibió nada de la 1.3.x: no era que tardara, era que no le tocaba. Dentro de la misma versión,
`expo-updates` descarga al abrir y aplica en la apertura siguiente, o al tocar «Reiniciar» en la franja
«Actualización de la app lista». La franja puede salir en mitad de una prueba: se aplica el update antes
de empezar el guion. Para forzarlo, dos veces y con
unos segundos entre medias:

```bash
adb shell am force-stop com.alejandrohernandez.listacompra
adb shell monkey -p com.alejandrohernandez.listacompra -c android.intent.category.LAUNCHER 1
```

y mirar el pie.

**Los APK de EAS caducan.** El 2026-11-02 los enlaces de los builds 1.3.0 y 1.3.1 (`5f8bd1c3`)
respondían `NoSuchKey`: el build sigue en la lista y el fichero ya no. Al terminar un build se
descarga el APK y se guarda fuera del repo, por ejemplo en `~/tools/apk/agora-<version>.apk`. Sin él,
volver a una versión exige un build nuevo.

## Cómo prueba la sesión sola

Con el emulador arrancado, Claude Code recorre el guion solo. Es lo que pide la skill `probar-en-android` antes de pasar un guion a mano:

1. `adb devices` y la versión instalada, como arriba. Si no es la que toca, se para.
2. Para poner otra versión, `adb install -r <apk>`. Nunca desinstalar.
3. El flujo de Maestro del incremento. Si no existe, se escribe en `.maestro/` con la etiqueta del
   incremento.
4. Capturas con `adb exec-out screencap -p`, que la sesión puede mirar, y `maestro hierarchy` cuando
   un selector no encuentra nada.
5. Sin red: `adb shell cmd connectivity airplane-mode enable` y `disable`.
6. El resultado, con versión y emulador, en el diario de la fase.

Maestro dice si un texto está, no si se lee: la letra al 200 % y el modo oscuro se miran en las
capturas. TalkBack viene en la imagen del emulador, pero oírlo sigue siendo a mano.

**Estado el 2026-11-02, 20:40:** en el segundo ordenador están `adb` 37.0.1, Maestro 2.12.1 y
Temurin 21.0.13 en `~/tools`, y el APK 1.3.1 del build `08f58498` en
`~/tools/apk/agora-1.3.1-08f58498.apk` (122.608.133 bytes, SHA-256
`fffec820418b4419300e67f1e40bb0179fbd1bc5506d0b8e463b8cf523d88f30`). El guion de
`pin-unirse.yaml` se recorrió en el POCO partido en tramos, como se cuenta arriba. Resultado y
hallazgos en `docs/phases/fase-15.md`, apartado 13.

«Estás dentro como Ana» lo tapa la cabecera, también al 100 % de letra (hallazgo 2 del apartado 13 y
apartado 15). Desde el T-16.3 (2026-12-24) los flujos del PIN esperan el selector («E2E PIN, lista
actual»), abren «Miembros y código de invitación», leen el código en su tarjeta y comprueban a Ana en
dos sitios: «Como Ana» en el selector y su fila en Miembros, que desde el T-16.5 dice «Ana (tú)».
