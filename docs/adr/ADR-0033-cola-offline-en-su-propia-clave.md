# ADR-0033: La cola offline se guarda en su propia clave

- Estado: Aceptado (2026-12-26)
- Fecha: 2026-12-26
- Relacionado: [ADR-0008](ADR-0008-persistencia-local-de-la-cache.md),
  [ADR-0009](ADR-0009-cola-de-mutaciones-offline.md),
  [ADR-0010](ADR-0010-id-del-articulo-generado-en-el-cliente.md)

## Contexto

ADR-0009 guardaba las mutaciones en pausa dentro de `query-cache`, junto a las lecturas. Esa clave
tiene un `buster` con la versión y el id del update, y caduca a los 7 días. Al cambiar de update, la
caché entera se tiraba, y con ella lo que alguien hubiera hecho sin red. No salía ningún error.

El fallo se reprodujo con un test antes de arreglarlo (`mutation-queue.test.ts`). El incremento 5 del
T-15 lo hace más frecuente, porque la app pasa a ofrecer los updates y a reiniciarse para aplicarlos.

Las lecturas y la cola no son lo mismo. Una lectura perdida se vuelve a pedir; una escritura que solo
está en el móvil no está en ningún otro sitio.

## Alternativas

- **No reiniciar mientras haya cola.** No cubre el update que la parte nativa aplica sola en el
  arranque siguiente, que es el caso normal.
- **Quitar el id del update del `buster`.** Salva la cola y deja las lecturas expuestas a que el código
  nuevo las lea con otra forma, que es lo que el `buster` evita.
- **Subir la cola antes de reiniciar.** Sin red no se puede, y sin red es cuando hay cola.

## Decisión

1. La cola vive en `mutation-queue-v1`, aparte de `query-cache`. No lleva `buster` ni caduca.
2. El número de la clave es el formato. Solo cambia si cambia la forma de lo guardado, y entonces el
   mismo cambio trae la conversión desde el anterior.
3. Se escribe en cuanto cambia, sin esperar al segundo de margen de la caché, y sin el `context` del
   rollback, que al reanudar no se usa.
4. Al arrancar se juntan la clave nueva y las mutaciones que quedaran en el `query-cache` de una 1.3.1
   anterior, aunque su `buster` no case, sin repetir y en el orden en que se hicieron.
5. Lo que no se entiende ni se envía ni se borra. Un cambio suelto con otra forma, o con una
   `mutationKey` que este código no registra, se queda en la cola para una versión que lo conozca. Si no
   se entiende la clave entera, su texto pasa a `mutation-queue-v1-unreadable-<hora>`. Si la clave no se
   puede leer, no se escribe encima.
6. Si la cola no se puede guardar, las mutaciones van en `query-cache` como antes. El primer fallo de
   escritura de cada arranque se registra, sin el contenido.
7. «Reiniciar» espera hasta 10 s a que acaben las escrituras en vuelo y los borrados con «Deshacer»
   abierto, guarda la cola y solo entonces recarga. Si no acaban, no reinicia y lo dice. Sin red no se ofrece.

Matiza ADR-0009 en dos cosas: dónde se guarda la cola, y que el `buster` ya no la descarta cuando cambia
la forma de las `variables`. Lo demás de ADR-0009 sigue vigente.

## Consecuencias

- Una mutación guardada por código viejo la ejecuta código nuevo. Cambiar la forma de las `variables` o
  una `mutationKey` obliga a seguir aceptando la anterior.
- Un arranque con código anterior a este (el bundle del APK 1.3.1, un rollback o un arranque de
  emergencia) no conoce la clave nueva. La cola se queda en disco, sin enviarse, hasta que vuelva a
  correr código nuevo.
- Nadie vuelve a leer la copia de una cola ilegible. Está en el móvil, pero recuperarla pide código
  que la entienda.
- Sin caducidad, un cambio puede enviarse semanas después de hacerse. Gana el último que escribe, así
  que puede pisar algo más reciente.
- Una escritura en vuelo cuando Android mata la app se sigue perdiendo si no llegó al servidor. Solo se
  guardan las que están en pausa, igual que antes.
- Si la sesión anónima se pierde, los cambios en cola salen con la sesión nueva y no llegan. Un alta la
  rechaza la RLS; un cambio o un borrado afecta a cero filas y no da error. Ya pasaba antes y sigue
  pendiente en el ROADMAP.
- Las lecturas siguen atadas al update. Un arranque en frío sin red que aplica un update deja la lista en
  blanco hasta que vuelva la conexión: la cola está en disco, pero lo que había en la lista no se ve.
- Entre guardar la cola y recargar hay un instante en que una escritura nueva con red se puede cortar.

## Fuentes

- `query-persister.ts`, `query-client.ts` y `build-info.ts`, leídos el 2026-12-26.
- `mutation-queue.test.ts`: los casos de cambio de update, caducidad y rescate.
- `expo-updates` 57.0.25 y `@tanstack/query-persist-client-core`, tipos y código instalados.
