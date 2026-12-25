# Orden de los prompts pendientes

Uno por sesión, de arriba abajo, con `/clear` entre uno y otro. Se copia el bloque de código del
fichero y se pega en la sesión nueva. Al cerrar un incremento, su prompt pasa a
[`../lanzados/`](../lanzados/) y su fila sale de esta tabla.

Si esto y el bloque «Estado» del [ROADMAP](../../ROADMAP.md) no coinciden, manda el ROADMAP.

## Listos para pegar

| Orden | Prompt | Qué hace | Antes tiene que estar |
| --- | --- | --- | --- |
| 1, el siguiente | [`T-16-6-entrada.md`](T-16-6-entrada.md) | Rehace la bienvenida, crear una lista y unirse | Nada: el T-16.5 está publicado |
| 2 | [`T-16-7-cierre.md`](T-16-7-cierre.md) | Pasada final por todas las pantallas y cierre del T-16 | El 1. Incluye poner primero tus deudas en Gastos (P-09) |

## Después, pero todavía sin prompt que se pueda pegar

Son los incrementos que quedan del T-15. Sus prompts están en el apartado 7 de la
[auditoría](../../../auditoria-2026-10-11.md), escritos el 2026-10-12, antes de que el T-16 se
quedara con parte del trabajo. **No se pegan tal cual**: antes se pide a la sesión «prepara el prompt
del incremento N del T-15», que lo reescribe aquí con la skill `prompt-de-paquete`.

| Orden | Incremento del T-15 | Qué hace | Qué ha cambiado desde que se escribió |
| --- | --- | --- | --- |
| 3 | 5 | Updates por aire y aviso de versión nueva | Le toca también el aviso en Sentry y «volver a esa lista» cuando se pierde la sesión (`fase-15.md`, apartado 14) |
| 4 | 7 | Realtime duplicado | Los puntos 1 a 3 están hechos y los 4, 5 y 6 los hizo el T-16.3. Queda el registro de canales y el resto del 7 |
| 5 | 8 | Mutaciones y textos de las fases 7 a 12 | El bloque 3 de las pantallas que se ven y los mensajes de miembros los hizo el T-16. Suma tres de miembros: invitado repetido (23505), rotar el código sin respuesta y el error del código sin «Reintentar» (`fase-16.md`, apartado 6). El área táctil son 48 dp, no 44 (P-02) |
| 6 | 12, nuevo | Volver a restablecer un PIN temporal perdido | No está en la auditoría: sale de P-06, opción B. Una RPC de solo lectura para el admin que diga qué filas tienen PIN, sin devolver el hash, con su `test:rls`. Con ese dato, Miembros deja de decir «Sin la app» de quien la tiene. Lleva migración: primero el diseño |
| 7 | 9 | Cobertura por carpeta | Los porcentajes son de octubre: se miden otra vez |
| 8 | 10 | Documentación y guion en el Android de las fases 7 a 15 | `CLAUDE.md` ya no lleva estado, y Recetas y Menú ya no tienen pantalla |
| 9 | 11 | Guía de prueba interna en Google Play | Pide cerrados los incrementos 5 y 6. El 6 ya lo está |

Las pruebas se hacen en el emulador `agora-movil` desde el 2026-12-24, no en el POCO: montaje y límites
en `docs/guias/e2e-con-maestro.md`. Donde un prompt viejo diga POCO, se lee emulador.

Sin prompt y sin sesión propia: el resto del guion de la fase 15 en el Android (`fase-15.md`,
apartado 4), que se puede recorrer en el emulador en cualquiera de las sesiones de arriba.
