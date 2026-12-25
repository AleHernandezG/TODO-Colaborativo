# Prompt de arranque · T-16 · Incremento 7 · Cierre del rediseño

Cierra el T-16: una pasada por todas las pantallas con TalkBack, la letra al máximo y el modo
oscuro, la lista de excepciones del test de diseño sin nada de las pantallas que se ven, los flujos
de Maestro al día y la skill `cerrar-paquete`.

Escrito el 2026-11-02 como incremento 8 y renumerado el 2026-11-03, cuando ADR-0028 sacó Recetas y
Menú de la app. Lo que diga el ROADMAP al llegar aquí manda sobre él.

Lo que se encuentra:

- Los incrementos 3 a 6 con sus pantallas rehechas, cada uno con su medida antes y después en
  `fase-16.md`.
- Las pantallas que se ven son 11 rutas de `src/app`: Bienvenida, Crear, Unirse, Lista, modo
  supermercado, Miembros, Tu PIN (la crea el T-15.6), Gastos, Nuevo gasto, Todos los gastos y Gasto.
  Además, el selector de listas y los diálogos.
- En `design-rules-exceptions.json` quedan 7 entradas (20 líneas) de `features/recipes` y
  `features/meal-planner`, que no tienen pantalla (ADR-0028). Se quedan con ese motivo: la lista no
  acaba vacía.
- Los cuatro flujos de `.maestro/`, al día y enteros en el emulador con el update del T-16.6
  (`v1.3.1 · 01a2aeac`), con el servidor que repone el update tras cada `clearState`.
- Lo pequeño que dejó el T-16.6 (`fase-16.md`, apartado 6): TalkBack lee el ejemplo «K7M-Q4RT» en vez del
  nombre del campo del código (se mira en todos los `Input` con ejemplo); el error de sin conexión sigue en
  pantalla al volver la red; el aviso de crear sin respuesta tapa «Tengo un código»; Tu PIN no usa
  `ShowDigitsToggle` y su botón no dice qué hace mientras envía; y «El resto del grupo verá los cambios» en el diálogo de fin de compra.
- La foto de partida en `docs/diseno/estado-de-partida.md`, para comparar.

Recuentos de partida: los del bloque «Estado» del ROADMAP. Se pega tal cual en la sesión.

---

```
Vas a cerrar el paquete T-16 de docs/plan/ROADMAP.md: comprobar las pantallas que se ven contra
DESIGN.md en el emulador, dejar la lista de excepciones del test de diseño solo con las de recetas y
menú, poner al día los flujos de Maestro y cerrar con la skill cerrar-paquete. Si algo no pasa, se arregla aquí si es pequeño o se
apunta en el ROADMAP con su motivo.

No hagas commit, push, eas update, eas build ni supabase db push: los hooks los bloquean y los
lanzo yo. Tampoco adb uninstall ni maestro cloud. Si al empezar git status trae algo, dímelo antes
de tocar nada.

El ritmo: me enseñas el plan y las decisiones de golpe, cada una con tu recomendación y la
alternativa que descartas. Si contesto «adelante», van como las propones. A partir de ahí solo te
paras en los casos de «Donde sí te paras».

Antes de nada, lee en este orden:
  1. docs/plan/ROADMAP.md, ficha del T-16 y «Cómo se cierra un paquete»
  2. docs/phases/fase-16.md entero
  3. docs/diseno/estado-de-partida.md
  4. docs/guias/prueba-de-cierre-en-dispositivo.md, apartado 4 (TalkBack)
  5. docs/guias/e2e-con-maestro.md y los cuatro flujos de .maestro/
  6. Las skills cerrar-paquete y probar-en-android

No explores src/ salvo para arreglar lo que salga de la pasada. Para un símbolo, el LSP.

Dónde escribes:
  - src/ solo para lo pequeño que salga de la pasada (una etiqueta, un token, un área táctil)
  - src/features/expenses/presentation/: en «Quién debe a quién», tus deudas van primero y después las
    de los demás (P-09, ya decidido). Se ordena al pintar, con su test; domain/ no cambia
  - la lista de excepciones del test de diseño: solo las 7 de recetas y menú, con su motivo
  - los flujos de .maestro/, solo si citan algo que cambió después del T-16.6
  - docs/diseno/estado-final.md (nuevo): la misma tabla que estado-de-partida, con lo de ahora
  - docs/phases/fase-16.md, docs/plan/ROADMAP.md, DESIGN.md («Lo que hoy no cumple»)

Qué no tocas:
  - lo que sea más que un arreglo pequeño: se apunta en el ROADMAP con su motivo
  - domain/, data/, el esquema y las RPC

Decisiones que tienes que tomar:
  1. Qué cuenta como arreglo pequeño: recomiendo menos de un fichero y sin cambiar el diseño.
     Lo demás, al ROADMAP
  2. Si los flujos de Maestro se corren enteros o por tramos: recomiendo enteros, con el update ya
     publicado y como dice docs/guias/e2e-con-maestro.md: clearState borra también el update
     descargado, y sin ese paso previo el flujo prueba el bundle del APK. Los del PIN llevan varios
     clearState y también van enteros, con el servidor que repone el update; npm run test:e2e tal
     cual prueba el bundle del APK

Casos límite:
  - una pantalla que el script no puede medir (un diálogo del sistema delante): se mide a mano con
    Accessibility Scanner y se dice
  - Supabase en pausa: se reanuda antes de medir; una pantalla medida en error no vale

Reglas que aplican aunque no lo parezca:
  - Regla 1: un arreglo pequeño no toca esquema, RLS, RPC ni lo que decide un ADR aceptado
  - Regla 5: cola-offline.yaml prueba que nada se pierde sin red; tiene que pasar
  - Regla 6: forbidden-claims.test.ts en verde, y revisor-interfaz mira cómo se combinan los textos
    en pantalla
  - Vocabulario: «lista» en la interfaz y en los documentos

Donde sí te paras:
  - si una pantalla tiene un fallo que impide usarla y no es pequeño
  - si cola-offline.yaml encuentra una escritura perdida: eso es la regla 5 y va antes que cerrar

Orden de trabajo:
  1. El plan, y esperas mi OK
  2. La pasada en el emulador agora-movil con probar-en-android: las pantallas que se ven con el script, en claro y oscuro,
     letra al 100 % y al máximo, y TalkBack por la lista, el modo supermercado, gastos, la bienvenida, crear y unirse
  3. Los arreglos pequeños y la lista de excepciones sin nada de las pantallas que se ven. architecture-guard y revisor-interfaz
     sobre lo tocado, uno detrás de otro
  4. Los flujos de Maestro, y npm run test:e2e en el emulador
  5. docs-drift-auditor sobre DESIGN.md, CLAUDE.md, las skills y los ADR que tocó el paquete
  6. La skill cerrar-paquete, con revisor-documentacion el último

Documentación que cambia:
  - docs/diseno/estado-final.md y fase-16.md: el cierre, con el recuento de controles por debajo de
    cada umbral antes y después
  - DESIGN.md: «Lo que hoy no cumple» con las de recetas y menú y lo que quede, cada una con su
    motivo
  - ADR-0028: el estado lo cambio yo si se acepta
  - ROADMAP: el T-16 cerrado y «Siguiente» con lo que toque del T-15
  - docs/tecnica/METODO-DE-TRABAJO.md si el script o el test de diseño cambiaron de forma

Terminado cuando:
  - las cinco condiciones de «Cómo se cierra un paquete» del ROADMAP
  - la lista de excepciones del test de diseño con las 7 entradas de recetas y menú y ninguna más
  - el script de inspección sin marcas en las pantallas que se ven con la letra al máximo, o cada marca
    explicada en estado-final.md
  - los cuatro flujos de Maestro pasan en el emulador
  - la versión del pie del emulador apuntada en fase-16.md

Al terminar: git status, qué entra en el commit, qué no y por qué, el mensaje en inglés y las
órdenes exactas.
```

## Lo que este prompt da por sentado

- Que los incrementos 3 a 6 están cerrados, cada uno con su prueba en el emulador.
- Que Recetas y Menú siguen fuera. Si volvieron, sus excepciones se arreglan antes de cerrar.
- Que los incrementos 7 y 8 del T-15 no se hicieron antes. Si se hicieron, lo que absorbió el T-16
  ya está en su sitio y el cierre lo comprueba igual.
