# Prompt de arranque · T-15 · Incremento 5 · Updates por aire y aviso de versión

La app se entera de que hay una versión nueva, los updates llegan sin depender de dos arranques en frío
y una sesión perdida deja rastro y camino de vuelta.

Reescrito el 2026-12-25 a partir del prompt del 2026-10-12 (apartado 7 de la auditoría), que ya no se
pega. Lo que cambia respecto a aquel: se suma lo de la sesión perdida (`fase-15.md`, apartado 14), la
franja y los avisos ya tienen diseño en `DESIGN.md`, y las pruebas son en el emulador.

Lo que se encuentra:

- `expo-updates` solo se usa para leer el id del pie (`src/shared/lib/build-info.ts`). Nadie comprueba ni
  aplica updates: se descargan en un arranque en frío y se aplican en el siguiente.
- **Cambiar de update tira la cola offline.** `cacheBuster()` lleva el id del update, y las mutaciones en
  pausa se guardan en la misma caché que ese valor invalida. Se deduce del código, no se ha visto en un
  móvil. Es lo primero que hay que resolver.
- El `runtimeVersion` sale de la `version` (`appVersion`). Los APK instalados que importan son 1.3.1, por
  el canal `preview`.
- `EXPO_PUBLIC_SENTRY_DSN` no está en el entorno `preview` de EAS, así que ningún APK manda fallos.
- No hay preguntas abiertas en `PREGUNTAS.md`; la siguiente libre es P-10. El siguiente ADR libre es el
  0032.

Recuentos de partida: los del bloque «Estado» del ROADMAP. Se pega tal cual en la sesión.

---

```
Vas a hacer el incremento 5 del paquete T-15 de docs/plan/ROADMAP.md: que la app se entere de que hay
una versión nueva, que los updates por aire se apliquen sin dos arranques en frío y que una sesión
perdida se note y se pueda recuperar. domain/ compara versiones y decide qué aviso toca; shared/lib
habla con expo-updates; presentation/ lo enseña.

No hagas commit, push, eas update, eas build ni supabase db push: los hooks los bloquean y los
lanzo yo. Tampoco adb uninstall ni maestro cloud. Si al empezar git status trae algo, dímelo antes
de tocar nada: lo que haya es mío y no se ordena ni se descarta.

El ritmo: me enseñas el plan y las decisiones de golpe, cada una con tu recomendación y la
alternativa que descartas. Si contesto «adelante», van como las propones. A partir de ahí solo te
paras en los casos de «Donde sí te paras».

Antes de nada, lee en este orden:
  1. docs/auditoria-2026-10-11.md, apartado 4 y los fallos 4, 6 y 7 del apartado 6
  2. docs/guias/despliegue.md, apartados 2 a 5
  3. docs/phases/fase-15.md, «La lista perdida» del apartado 14
  4. src/shared/lib/build-info.ts, query-persister.ts y observability.ts, src/shared/ui/BuildTag.tsx,
     src/shared/hooks/use-app-foreground.ts y src/features/session
  5. docs/adr/ADR-0009 (cola offline), ADR-0012 (el modelo de tabla compartida), ADR-0025 (lista
     activa) y ADR-0026 (volver con el PIN)
  6. DESIGN.md: StatusStrip, Snackbar, Dialog y la matriz de estados

Las skills: expo-stack antes de tocar src/ y supabase-data antes del SQL. La API de expo-updates, en
la versión de package.json, con context7 o la documentación oficial. upgrading-expo no se usa.

No explores fuera de esta lista. Para un símbolo, el LSP.

Dónde escribes:
  - src/shared/lib/updates.ts (nuevo, el único que comprueba, descarga y recarga),
    src/shared/hooks/use-ota-updates.ts (nuevo), build-info.ts, query-persister.ts y BuildTag.tsx
  - la feature o carpeta que apruebe el plan para la versión mínima, con su puerto y su adaptador; una
    feature nueva entra en el array features de eslint.config.js en el mismo cambio
  - src/features/session y la bienvenida, solo para la sesión perdida
  - src/shared/lib/i18n/es.json y en.json, a la vez
  - supabase/migrations/, solo con el diseño aprobado, y scripts/rls-isolation-test.mjs
  - docs/adr/, docs/guias/despliegue.md, docs/phases/fase-15.md, docs/plan/ROADMAP.md
  - DESIGN.md, si la pantalla de bloqueo o un aviso piden algo que no está
  - CLAUDE.md, docs/tecnica/ESTRUCTURA.md y docs/tecnica/GLOSARIO.md, solo lo que el cambio deje falso

Qué no tocas:
  - app.json: cambiar runtimeVersion es nativo y pide build nuevo. Primero apruebo el ADR
  - el SDK
  - join_community y sus seis estados: los APK instalados no conocen otros
  - la runtime 1.2.0: no se publica nada contra ella

Decisiones que tienes que tomar:
  1. Cómo sobrevive la cola offline a un cambio de update. Recomiendo guardar las mutaciones aparte de
     la caché de lecturas, con su propia versión. Descartado no recargar mientras haya cola: no cubre el
     update que se aplica solo en el siguiente arranque
  2. Cuándo se comprueba: en frío y al volver a primer plano, con un mínimo entre comprobaciones que
     propones tú. Un fallo sin red no avisa a nadie
  3. Cómo se aplica: aviso «Actualización lista» con «Reiniciar», nunca solo. Descartado recargar sin
     preguntar, que puede pillar a alguien escribiendo
  4. runtimeVersion por fingerprint en vez de appVersion: ADR nuevo, el 0032 si sigue libre, con lo que
     cuesta. El APK 1.3.1 deja de recibir updates el día que se cambie
  5. Dónde vive la versión mínima: una tabla compartida de solo lectura, con select para authenticated,
     sin política de escritura y fuera de Realtime. Compáralo con un fichero estático
  6. Dónde se cuelga el APK, porque los enlaces de EAS caducan. Gratis (regla 3)
  7. Qué guarda la app para ofrecer «volver a esa lista» y cuánto tiempo. El PIN no se guarda nunca
  8. Si cabe en una sesión. Si no, propón el corte antes de empezar

Casos límite y errores (ADR-0016):
  - __DEV__ o Updates.isEnabled a false: no se comprueba nada y no es un error
  - sin red al comprobar o al descargar: silencio, y se reintenta al volver
  - cola con cambios sin enviar en el momento de reiniciar: ninguno se pierde
  - arranque de emergencia (Updates.isEmergencyLaunch): el pie lo dice y va a observability
  - la versión mínima no se puede leer: la app sigue funcionando, nunca se bloquea por un fallo
  - versión por debajo de la mínima: pantalla con el botón de descarga. Entre la mínima y la última:
    aviso que se puede cerrar
  - versiones con distinto número de cifras o con un texto raro: la comparación tiene su test
  - lista guardada en disco y sesión anónima nueva: aviso a observability sin nombre, PIN ni código

Reglas que aplican aunque no lo parezca:
  - Regla 1: ni esquema, ni RLS, ni app.json sin mi OK, con números
  - Regla 5: ninguna escritura se pierde al cambiar de update; la tabla nueva lleva su comprobación en
    test:rls
  - Regla 6: ningún texto dice que los datos están al día. «Actualización» habla de la app
  - Vocabulario: «lista» en la interfaz

Donde sí te paras:
  - el diseño de la tabla, antes de escribir el .sql, ya revisado por migration-reviewer
  - el ADR de fingerprint, antes de tocar app.json
  - si la cola no se puede salvar sin cambiar cómo se guarda lo que ya hay en los móviles 1.3.1

Orden de trabajo:
  1. El plan con las decisiones y los dibujos de lo que se ve nuevo, y esperas mi OK
  2. La cola frente al cambio de update, con un test que falle antes
  3. updates.ts, el hook, el aviso y el pie, que distingue desarrollo, bundle del APK, update y
     arranque de emergencia; una pulsación larga enseña canal y runtime
  4. La versión mínima: diseño, migration-reviewer, mi OK, migración, y la aplico yo con la skill
     aplicar-migracion
  5. La sesión perdida: aviso a observability y «volver a esa lista» desde la bienvenida
  6. architecture-guard, después revisor-interfaz, y pr-review-toolkit:silent-failure-hunter sobre el
     código de updates. Uno detrás de otro. Si alguno no está disponible, se dice
  7. Me das la orden de eas update. Lo lanzo yo
  8. La prueba en el emulador agora-movil con probar-en-android: ver llegar un segundo update al volver
     a primer plano, reiniciar con un artículo en la cola y comprobar que llega al servidor,
     subir la versión mínima y ver el bloqueo, y volver a una lista tras perder la sesión
  9. qa-runner y, el último, revisor-documentacion

Documentación que cambia:
  - fase-15.md, un apartado nuevo con el incremento 5 y su guion
  - despliegue.md: EXPO_PUBLIC_SENTRY_DSN como variable obligatoria del entorno preview, con la orden
    para añadirla, que lanzo yo, y dónde se cuelga el APK
  - el ADR de runtimeVersion y, si hay tabla, la skill supabase-data
  - ROADMAP: el bloque «Estado» y lo que se cierre de «Lo que se arrastra»
  - CLAUDE.md: si hay tabla sin community_id, «supermarkets y catalog_products son las únicas tablas sin
    community_id» y «única tabla compartida» dejan de ser verdad; el recuento de test:rls; y la lista de
    features, también en ESTRUCTURA.md, si nace una
  - este prompt pasa a lanzados/, con su fila fuera de ORDEN.md y el enlace del ROADMAP corregido
  - ORDEN.md, y el prompt del incremento 7 con la skill prompt-de-paquete

Terminado cuando:
  - un artículo añadido sin red llega al servidor después de aplicar un update, visto en el emulador
  - un update publicado se ofrece al volver a primer plano, sin cerrar la app
  - el pie distingue los cuatro orígenes, con su test
  - test:rls pasa con las comprobaciones nuevas y el número queda apuntado
  - npm run typecheck limpio, npm run lint con 0 errores, npm test en verde con la cobertura de
    jest.config.js, y los recuentos apuntados

Al terminar: git status, qué entra en el commit, qué no y por qué, el mensaje en inglés y las
órdenes exactas.
```

## Lo que este prompt da por sentado

- Que el T-16 está cerrado y publicado. Si no, se cierra antes.
- Que hay APK 1.3.1 instalado en el emulador y que Alejandro publica dos updates durante la prueba: el
  segundo hace falta para ver llegar uno.
