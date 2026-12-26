# Prompt de arranque · T-15 · Incremento 5b · Versión mínima y runtime por fingerprint

La app sabe si su APK se ha quedado viejo: avisa si hay otro mejor y se cierra el paso si ya no vale.

Es la segunda mitad del incremento 5. La 5a hizo la cola offline en su propia clave, los updates por aire,
el pie y la sesión perdida (`fase-15.md`, apartado 16). Alejandro aprobó el corte y las decisiones 1 a 4 de
este prompt el 2026-12-26; falta su OK al diseño concreto de la tabla y al ADR.

Lo que se encuentra:

- `src/shared/lib/updates.ts`, `UpdateStrip` y el pie con cuatro orígenes ya existen. Un update no cambia
  la parte nativa: para eso hace falta un APK nuevo, y hoy nadie se entera de que lo hay.
- El `runtimeVersion` sale de la `version` (`appVersion`). El fingerprint de Android calculado en local el
  2026-12-26 tenía 131 fuentes; se vuelve a calcular.
- Los enlaces de descarga de EAS caducan. El APK de la 1.3.1 está en `~/tools/apk/`.
- El siguiente ADR libre para esto es el 0032, reservado al fingerprint: el 0033 ya existe. La siguiente
  pregunta libre es P-10.

Recuentos de partida: los del apartado 16 de `fase-15.md`. `test:rls` parte de 113/113. Se pega tal cual.

---

```
Vas a hacer el incremento 5b del paquete T-15 de docs/plan/ROADMAP.md: que la app sepa si su APK es
demasiado viejo. domain/ compara versiones y decide qué toca; data/ lee la tabla; presentation/ lo
enseña.

No hagas commit, push, eas update, eas build, gh release create ni supabase db push: los lanzo yo.
Tampoco adb uninstall ni maestro cloud. Si al empezar git status trae algo, dímelo antes de tocar nada:
lo que haya es mío y no se ordena ni se descarta.

El ritmo: me enseñas el plan y las decisiones de golpe, cada una con tu recomendación y la alternativa
que descartas. Si contesto «adelante», van como las propones y solo te paras en «Donde sí te paras».

Antes de nada, lee en este orden:
  1. docs/phases/fase-15.md, apartado 16
  2. docs/guias/despliegue.md, apartados 2 a 5
  3. docs/adr/ADR-0012 (tabla compartida) y ADR-0033 (la cola y los updates)
  4. src/shared/lib/updates.ts y build-info.ts, src/shared/ui/UpdateStrip.tsx, src/app/_layout.tsx y
     src/features/session
  5. scripts/rls-isolation-test.mjs, solo las comprobaciones del catálogo: son el patrón
  6. DESIGN.md: «Actualización de la app», StatusStrip y la matriz de estados

Las skills: supabase-data antes del SQL, expo-stack antes de tocar src/ y adr para el 0032. El
fingerprint, con context7 o la documentación oficial de la versión de package.json. upgrading-expo no se
usa.

No explores fuera de esta lista. Para un símbolo, el LSP.

Dónde escribes:
  - src/features/app-version (nueva): domain, data, presentation e index.ts, y su entrada en el array
    features de eslint.config.js en el mismo cambio
  - src/app/_layout.tsx, para montar el bloqueo
  - src/shared/lib/i18n/es.json y en.json, a la vez
  - supabase/migrations/, con el diseño aprobado, y scripts/rls-isolation-test.mjs
  - docs/adr/ADR-0032, docs/guias/despliegue.md, docs/phases/fase-15.md, docs/plan/ROADMAP.md, DESIGN.md
    y .claude/skills/supabase-data/SKILL.md
  - CLAUDE.md, docs/tecnica/ESTRUCTURA.md y docs/tecnica/GLOSARIO.md, solo lo que el cambio deje falso

Qué no tocas:
  - app.json: cambiar runtimeVersion es nativo y va con el próximo build, no en esta sesión
  - el SDK
  - src/shared/lib/mutation-queue.ts y query-persister.ts: cerrados en la 5a
  - join_community y sus seis estados: los APK instalados no conocen otros
  - la runtime 1.2.0: no se publica nada contra ella

Decisiones. De la 1 a la 4, aprobadas en su línea general y te toca concretarlas; la 5 es propuesta:
  1. ADR-0032: runtimeVersion por fingerprint, aplicado con el próximo build nativo, con un
     fingerprint.config.js que ignore scripts y .gitignore. Descartado seguir con appVersion, que depende
     de acordarse de subir la versión. Coste: el APK 1.3.1 deja de recibir updates ese día
  2. Tabla app_releases, una fila por plataforma con mínima, última y URL. Select para authenticated, sin
     política de escritura y fuera de Realtime. Descartado un fichero estático: otro servicio que cuidar
  3. Solo bloquea con una lectura hecha en ese arranque, nunca con un dato guardado en disco
  4. El APK, en GitHub Releases, y la publicación la hago yo. Comprueba antes, sin escribir nada, si el
     repositorio es público: si es privado, el enlace no lo abre quien no tenga acceso, y hay que decidir
     otro sitio gratuito
  5. Qué pasa con la cola offline de quien se queda bloqueado. Recomiendo decir en la pantalla que se
     instale encima, sin desinstalar, porque desinstalar borra la cola y la sesión

Casos límite y errores (ADR-0016):
  - sin red, servidor mudo, tabla vacía o fila sin formato: la app funciona y no se bloquea. Sin red no se
    registra nada; lo demás va a observability
  - versión por debajo de la mínima: pantalla con el botón de descarga
  - entre la mínima y la última: aviso que se puede cerrar
  - versiones con distinto número de cifras o con texto raro: la comparación tiene su test, y lo que no se
    entiende no bloquea
  - el enlace no se puede abrir: se dice, y la pantalla sigue ahí
  - el botón atrás en la pantalla de bloqueo sale de la app
  - el aviso de versión y la franja de «Actualización de la app lista» a la vez: una sola, decide cuál

Reglas que aplican aunque no lo parezca:
  - Regla 1: ni esquema, ni RLS, ni app.json sin mi OK, con números
  - Regla 3: solo gratis
  - Regla 5: la tabla nueva lleva su comprobación en test:rls: la lee una sesión, no la lee anon sin
    sesión y nadie la escribe desde el cliente
  - Regla 6: ningún texto dice que los datos están guardados ni al día. «Actualización» y «versión» hablan
    de la app
  - Vocabulario: «lista» en la interfaz

Donde sí te paras:
  - el diseño de la tabla, ya revisado por migration-reviewer, antes de escribir el .sql
  - el ADR-0032, que queda Propuesto hasta que yo lo acepte
  - si el repositorio es privado y GitHub Releases no sirve
  - antes de subir la versión mínima en la base real: la leen todos los APK que lleven este código

Orden de trabajo:
  1. El plan con las decisiones y los dibujos, y esperas mi OK
  2. domain/ con su comparación de versiones y sus tests
  3. El diseño de la tabla, migration-reviewer, mi OK, la migración y su test:rls. La aplico yo con la
     skill aplicar-migracion, y después se regenera db.types.ts
  4. data/ y presentation/: el bloqueo y el aviso
  5. ADR-0032
  6. architecture-guard, después revisor-interfaz, y pr-review-toolkit:silent-failure-hunter. Uno detrás
     de otro. Si alguno no está disponible, se dice y esa revisión se hace a mano
  7. Me das la orden de eas update. Lo lanzo yo
  8. La prueba en el emulador agora-movil con probar-en-android: el aviso, el bloqueo, atrás, sin red y la
     letra al 200 %. Al terminar, la fila de app_releases vuelve a su valor
  9. qa-runner y, el último, revisor-documentacion

Documentación que cambia:
  - fase-15.md, un apartado nuevo con su guion
  - despliegue.md: dónde se cuelga el APK y cómo se sube la versión mínima, paso a paso
  - docs/README.md, la fila del 0032, y la skill supabase-data con la tabla nueva
  - ROADMAP: el bloque «Estado» y «Los APK de EAS caducan» de «Lo que se arrastra»
  - CLAUDE.md: «supermarkets y catalog_products son las únicas tablas sin community_id» y «única tabla
    compartida» dejan de ser verdad; el recuento de test:rls y la lista de features, también en
    ESTRUCTURA.md
  - este prompt pasa a lanzados/, con su fila fuera de ORDEN.md

Terminado cuando:
  - con la mínima por encima de la instalada, el emulador enseña el bloqueo, y con la fila en su valor la
    app vuelve a abrir
  - sin red la app abre igual, visto en el emulador
  - la comparación de versiones tiene test con versiones de distinto largo y con texto raro
  - test:rls pasa con más de 113 comprobaciones y el número queda apuntado
  - npm run typecheck limpio, npm run lint con 0 errores, npm test en verde con la cobertura de
    jest.config.js, y los recuentos apuntados

Al terminar: git status, qué entra en el commit, qué no y por qué, el mensaje en inglés y las órdenes
exactas.
```

## Lo que este prompt da por sentado

- Que la 5a está commiteada, publicada y vista en el emulador. Si no, se cierra antes.
- Que el ADR-0033 está aceptado o, al menos, que nadie ha pedido cambiarlo.
