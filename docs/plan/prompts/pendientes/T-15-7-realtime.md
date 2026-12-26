# Prompt de arranque · T-15 · Incremento 7 · Un canal de Realtime por tema

Dos pantallas que escuchan lo mismo comparten el canal, y ningún canal se queda muerto sin aviso.

Reescrito el 2026-12-26 a partir del prompt del 2026-10-12 (apartado 7 de la auditoría), que ya no se
pega. Los puntos 1 a 3 los hizo el arreglo de Gastos (`fase-15.md`, apartado 14) y los 4, 5 y 6 el
T-16.3. Queda lo que sigue.

Lo que se encuentra:

- `items`, `expenses`, `presence`, `recipes` y `meal_plan_slots` abren su canal desde la pantalla. Dos
  pantallas iguales a la vez piden el mismo tema dos veces. `members` ya no: lo abre `<MembersRealtime />`
  una vez en la raíz.
- Reabrir un tema mientras el anterior está en `leaving` deja el canal muerto, sin aviso.
- `useItemsRealtime`, `useExpensesRealtime` y `useMembersRealtime` son casi el mismo hook tres veces, y los
  tres miran `queryClient.isMutating() > 0`. Un cambio en pausa cuenta como en curso, así que sin red
  reprograman el refresco cada 300 ms.
- Recetas y Menú no tienen pantalla desde el T-16.3 (ADR-0028), pero su código sigue y abre el canal dentro
  de la lectura.
- Cuándo se puede cerrar el aviso del PIN lo decide `use-pin-reminder.ts`, sin test. Va aquí porque ese
  hook lee los miembros.

Recuentos de partida: los del bloque «Estado» del ROADMAP y los que deje la 5b. `test:realtime` parte de
18/18, medido el 2026-12-25. Se pega tal cual.

---

```
Vas a hacer el incremento 7 del paquete T-15 de docs/plan/ROADMAP.md: un registro de canales de Realtime
con recuento de referencias. shared/lib lleva el registro, data/ se suscribe a través de él y
presentation/ no nota el cambio.

No hagas commit, push, eas update, eas build ni supabase db push: los lanzo yo. Tampoco adb uninstall ni
maestro cloud. Si al empezar git status trae algo, dímelo antes de tocar nada: lo que haya es mío y no se
ordena ni se descarta.

El ritmo: me enseñas el plan y las decisiones de golpe, cada una con tu recomendación y la alternativa
que descartas. Si contesto «adelante», van como las propones y solo te paras en «Donde sí te paras».

Antes de nada, lee en este orden:
  1. docs/phases/fase-15.md, apartado 14: cómo se reprodujo el canal repetido y qué quedó fuera
  2. La skill expo-stack, que tienes que cargar: el apartado «Realtime» entero
  3. src/shared/lib/__fixtures__/offline-realtime.ts, el RealtimeClient real con un socket que no conecta
  4. subscribeMembers en src/features/community/data/supabase-community-repository.ts,
     supabase-presence-repository.ts y la suscripción de los repositorios de items, expenses, recipes y
     meal-planner
  5. use-members-realtime.ts, use-items-realtime.ts, use-expenses-realtime.ts y sus tests
  6. use-pin-reminder.ts y domain/pin-reminder.ts, en community
  7. scripts/realtime-check.mjs

El comportamiento de realtime-js al repetir un tema y al salir de él, en la versión de package.json: con
context7 o leyendo su código en node_modules. upgrading-expo no se usa.

No explores fuera de esta lista. Para un símbolo, el LSP.

Dónde escribes:
  - src/shared/lib/, el registro y su test
  - la suscripción en data/ de community, items, expenses, recipes y meal-planner
  - los tres hooks use-*-realtime.ts y, si se junta lo repetido, un hook en src/shared/hooks
  - src/features/community/domain/pin-reminder.ts, su hook y sus tests
  - docs/phases/fase-15.md, docs/plan/ROADMAP.md y .claude/skills/expo-stack/SKILL.md
  - docs/tecnica/ESTRUCTURA.md, solo lo que el cambio deje falso

Qué no tocas:
  - la publicación de Realtime ni ninguna política: es esquema
  - mutation-queue.ts, query-persister.ts y updates.ts: cerrados en la 5a
  - las pantallas de Recetas y Menú, que siguen escondidas (ADR-0028)
  - los sitios que ya montan <MembersRealtime />: se queda como está

Decisiones que tienes que traer:
  1. Quién lleva la cuenta. Recomiendo un registro en src/shared/lib con una entrada por tema: el primero
     abre, los demás se apuntan y el último cierra. Descartado abrir cada canal una vez en la raíz, como
     members: tendría canales abiertos de pantallas que nadie mira
  2. Reabrir un tema que se está cerrando. Recomiendo esperar a que removeChannel termine y abrir después,
     sin que quien se suscribe lo note. Descartado un sufijo aleatorio en el tema: presence dejaría de ver
     a los demás
  3. Qué recibe quien se apunta a un canal ya abierto. Recomiendo darle el último estado al momento, para
     que la franja no diga «desconectado» sin motivo
  4. Presencia. Lleva la clave de la persona en la configuración del canal: di si entra en el registro con
     la clave formando parte de la entrada o se queda aparte
  5. Los cambios en pausa. Recomiendo contar solo los que están en curso, no los pausados. Mira antes qué
     pasa con lo optimista si se refresca con cambios en pausa: si el refresco lo borra de la pantalla,
     dímelo y no lo cambies a ciegas
  6. Si los tres hooks se juntan en uno. Recomiendo que sí, con las claves a invalidar como parámetro
  7. dismissed pasa a pinReminderFor y se prueba en domain/

Casos límite:
  - dos suscriptores del mismo tema y se va uno: el otro sigue recibiendo
  - cerrar y abrir seguido, y cambiar de lista A a B y volver a A
  - el cierre llega antes de que el canal haya llegado a SUBSCRIBED
  - sin red al abrir, y la red vuelve: conecta solo y refresca
  - removeChannel falla o no contesta: el tema no se queda bloqueado para siempre
  - la única admin de una lista no puede cerrar «Ponte un PIN»

Reglas que aplican aunque no lo parezca:
  - Regla 1: nada de esquema ni de RLS sin mi OK
  - Regla 5: el filter community_id=eq.<id> no se pierde y la clave del registro lleva el community_id. Un
    suscriptor de una lista no recibe eventos de otra: test que lo demuestre
  - Regla 6: si algún texto cambia, no dice que los datos están al día
  - ADR-0016: abrir un canal es la excepción a assertOnline; un fallo del canal es estado, no un aviso
  - Vocabulario: «lista» en la interfaz

Donde sí te paras:
  - si un fallo de los de arriba no se reproduce en un test antes del arreglo
  - si test:realtime baja de 18/18
  - si lo de los cambios en pausa cambia lo que se ve sin red

Orden de trabajo:
  1. El plan con las decisiones, y esperas mi OK
  2. Un test que falle por cada fallo: tema repetido, tema en leaving y refresco con cambios en pausa
  3. El registro, y data/ pasando por él, feature a feature
  4. Los hooks y el aviso del PIN
  5. architecture-guard, y después pr-review-toolkit:silent-failure-hunter. Uno detrás de otro. Si alguno
     no está disponible, se dice y esa revisión se hace a mano
  6. Me das la orden de eas update. Lo lanzo yo
  7. La prueba con probar-en-android en agora-movil y agora-tableta a la vez: un artículo, un gasto y un
     miembro que cambian en uno y llegan al otro, cambiar de lista y volver, y cortar y recuperar la red
  8. qa-runner y, el último, revisor-documentacion

Documentación que cambia:
  - fase-15.md, un apartado nuevo con su guion
  - expo-stack: el apartado «Realtime», que hoy dice que dos pantallas iguales abren dos canales
  - ROADMAP: el bloque «Estado», «Lo que queda de Realtime para el incremento 7» y el punto del aviso del
    PIN de «Lo que se arrastra»
  - este prompt pasa a lanzados/, con su fila fuera de ORDEN.md, y el prompt del incremento 8 con la skill
    prompt-de-paquete

Terminado cuando:
  - los tres fallos tienen un test que se vio en rojo antes del arreglo
  - el único .channel( de src/ fuera de los tests y sus dobles está en el registro, o el de presencia tiene
    su motivo escrito
  - test:realtime da 18/18 o más contra el real
  - un cambio hecho en un emulador llega al otro después de cambiar de lista y volver
  - npm run typecheck limpio, npm run lint con 0 errores, npm test en verde con la cobertura de
    jest.config.js, y los recuentos apuntados

Al terminar: git status, qué entra en el commit, qué no y por qué, el mensaje en inglés y las órdenes
exactas.
```

## Lo que este prompt da por sentado

- Que la 5b está cerrada. Si se adelanta este, no pasa nada: no comparten ficheros salvo los documentos.
- Que Recetas y Menú siguen sin pantalla.
