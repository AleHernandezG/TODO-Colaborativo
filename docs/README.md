# Documentación

Organizada por **para qué sirve cada documento**, no por tema. Si buscas algo:

| Quieres...                                     | Vete a                                                         |
| ---------------------------------------------- | -------------------------------------------------------------- |
| Entender qué es la app y qué se va a construir | [`especificacion-y-roadmap.md`](./especificacion-y-roadmap.md) |
| Saber **por qué** algo está hecho como está    | [`adr/`](./adr/)                                               |
| Ver qué se hizo en cada fase y cómo probarlo   | [`phases/`](./phases/)                                         |
| Hacer una tarea concreta paso a paso           | [`guias/`](./guias/)                                           |
| Saber **por dónde va** el proyecto y qué sigue | [`plan/ROADMAP.md`](./plan/ROADMAP.md), bloque «Estado»          |
| Arrancar el siguiente incremento               | [`plan/prompts/pendientes/ORDEN.md`](./plan/prompts/pendientes/ORDEN.md) |
| Responder una duda que me toca decidir         | [`plan/PREGUNTAS.md`](./plan/PREGUNTAS.md)                      |
| Saber dónde va un fichero nuevo                | [`tecnica/ESTRUCTURA.md`](./tecnica/ESTRUCTURA.md)              |
| Ver versiones y licencias de las dependencias  | [`tecnica/STACK.md`](./tecnica/STACK.md)                        |
| Traducir un término del dominio a código       | [`tecnica/GLOSARIO.md`](./tecnica/GLOSARIO.md)                  |
| Entender cómo está montado Claude Code         | [`tecnica/METODO-DE-TRABAJO.md`](./tecnica/METODO-DE-TRABAJO.md) |
| Las reglas duras que sigue el proyecto         | [`../CLAUDE.md`](../CLAUDE.md)                                 |
| Saber qué aspecto tiene que tener una pantalla | [`../DESIGN.md`](../DESIGN.md)                                 |
| Ver cómo mide hoy cada pantalla                | [`diseno/estado-final.md`](./diseno/estado-final.md)           |
| Ver cómo estaba cada pantalla antes del T-16   | [`diseno/estado-de-partida.md`](./diseno/estado-de-partida.md) |
| Ver los bocetos del rediseño, en claro, oscuro y al 200 % | [`diseno/bocetos.html`](./diseno/bocetos.html)       |

El criterio y sus motivos están en
[ADR-0003](./adr/ADR-0003-estructura-del-repositorio.md), ampliado por
[ADR-0027](./adr/ADR-0027-metodo-de-trabajo-con-paquetes-y-hooks.md) con `plan/` y `tecnica/`. El
método se tomó de DietMetric, otro repositorio de Alejandro que trabaja igual. Quien venga de allí:
aquí los ADR siguen en `adr/` y el diario de cada paquete es `phases/fase-N.md`.

## Decisiones de arquitectura

| ADR                                                              | Decisión                                                 | Estado                            |
| ---------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------- |
| [0001](./adr/ADR-0001-eleccion-de-backend.md)                    | Supabase como backend                                    | Aceptado                          |
| [0002](./adr/ADR-0002-modelo-de-sesion-y-rls.md)                 | Sesión anónima + RLS vía `security definer`              | Aceptado y **verificado** (11/11) |
| [0003](./adr/ADR-0003-estructura-del-repositorio.md)             | Repo de una sola app, sin monorepo                       | Aceptado                          |
| [0004](./adr/ADR-0004-libreria-de-ui.md)                         | NativeWind + Paper solo para overlays                    | Aceptado                          |
| [0005](./adr/ADR-0005-reparto-de-gastos.md)                      | El reparto de gastos exige identidad no suplantable      | Aceptado                          |
| [0006](./adr/ADR-0006-fotos-de-articulos-en-storage.md)          | Fotos en un bucket privado, no en la fila                | Aceptado                          |
| [0007](./adr/ADR-0007-ruta-versionada-de-las-fotos.md)           | Ruta de la foto versionada por artículo                  | Aceptado                          |
| [0008](./adr/ADR-0008-persistencia-local-de-la-cache.md)         | AsyncStorage para la caché, no MMKV                      | Aceptado                          |
| [0009](./adr/ADR-0009-cola-de-mutaciones-offline.md)             | Cola de mutaciones con `setMutationDefaults`             | Aceptado                          |
| [0010](./adr/ADR-0010-id-del-articulo-generado-en-el-cliente.md) | El id del artículo lo pone el cliente                    | Aceptado                          |
| [0011](./adr/ADR-0011-caducidad-y-rotacion-del-join-code.md)     | El `join_code` caduca y se puede rotar                   | Aceptado y **verificado** (24/24) |
| [0012](./adr/ADR-0012-catalogo-de-productos-de-supermercado.md)  | Catálogo de productos para imagen y precio de referencia | Aceptado                          |
| [0013](./adr/ADR-0013-fuente-del-catalogo-mercadona.md)          | El catálogo sale del dataset público de Mercadona        | Aceptado                          |
| [0014](./adr/ADR-0014-origen-de-la-foto-del-articulo.md)         | Origen de la foto del artículo                           | Aceptado                          |
| [0015](./adr/ADR-0015-pin-por-miembro-para-identidad-no-suplantable.md) | PIN de 4 dígitos por miembro para identidad              | Aceptado y **verificado**         |
| [0016](./adr/ADR-0016-clasificacion-de-errores-y-mensaje-al-usuario.md) | Clasificación de errores y mensaje al usuario            | Aceptado                          |
| [0017](./adr/ADR-0017-gestion-de-miembros-y-roles.md)            | Gestión de miembros, roles y participantes invitados     | Aceptado                          |
| [0018](./adr/ADR-0018-exportacion-de-lista-a-pdf.md)             | Exportación de lista a PDF (RF-8)                        | Aceptado                          |
| [0019](./adr/ADR-0019-observabilidad-y-crash-reporting-con-sentry.md) | Observabilidad y crash reporting con Sentry        | Aceptado y **verificado**         |
| [0020](./adr/ADR-0020-notificaciones-push-con-expo.md)          | Notificaciones push colaborativas con Expo               | Aceptado y **verificado** (56/56) |
| [0021](./adr/ADR-0021-modulo-de-recetas-y-volcado-a-lista.md)   | Módulo de recetas y volcado a lista de compra            | Aceptado y **verificado** (61/61) |
| [0022](./adr/ADR-0022-planificador-semanal-de-menus-y-consolidacion.md) | Planificador semanal de menús y consolidación    | Aceptado y **verificado** (65/65) |
| [0023](./adr/ADR-0023-foto-en-alta-de-articulos-y-portada-de-recetas.md) | Foto en el alta de artículos y portada de recetas | Aceptado                          |
| [0024](./adr/ADR-0024-modo-supermercado-y-categorias-de-articulos.md)    | Modo supermercado y categorías de artículos       | Aceptado                          |
| [0025](./adr/ADR-0025-varias-listas-por-usuario-y-lista-activa.md) | Varias listas por usuario y lista activa             | Aceptado (RLS 70/70)              |
| [0026](./adr/ADR-0026-pin-fuera-de-members-y-recuperacion-de-identidad.md) | El PIN sale de `members`; identidad sin PIN no reclamable | Aceptado; migración A aplicada (vista el 2026-10-31, comprobada el 2026-11-02), B aplicada el 2026-11-17 ([ADR-0029](./adr/ADR-0029-pin-temporal-expuesto-y-migracion-b-acotada.md)) |
| [0027](./adr/ADR-0027-metodo-de-trabajo-con-paquetes-y-hooks.md) | Método de trabajo con paquetes, hooks y revisores        | Aceptado                          |
| [0028](./adr/ADR-0028-navegacion-por-pestanas.md) | Navegación por pestañas con Lista y Gastos, sin Recetas ni Menú | Aceptado                   |
| [0029](./adr/ADR-0029-pin-temporal-expuesto-y-migracion-b-acotada.md) | El PIN temporal sale expuesto y la migración B no deja filas libres | Aceptado; migración aplicada el 2026-11-17 |
| [0030](./adr/ADR-0030-alta-de-articulos-sin-sugerencias-del-catalogo.md) | El alta de artículos no sugiere productos del catálogo | Aceptado |
| [0031](./adr/ADR-0031-alta-solo-con-nombre-y-pasillos-sin-emojis.md) | El alta pide solo el nombre, y los pasillos van sin emojis | Aceptado; sustituye el punto 1 de 0023 y los emojis de 0024 |
| [0033](./adr/ADR-0033-cola-offline-en-su-propia-clave.md) | La cola offline se guarda en su propia clave | Aceptado; matiza de 0009 dónde se guarda la cola y qué hace el `buster` con ella. El 0032 está reservado para `runtimeVersion` por fingerprint |

Formato [Nygard](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions):
Contexto, Decisión, Alternativas consideradas, Consecuencias. Numeración correlativa y sin
reutilizar números.

Un ADR **no se edita para cambiar de opinión**. Registra lo que se sabía en una fecha; si la
decisión cambia, se escribe uno nuevo que diga que supersede al viejo. Lo único que se
actualiza sobre uno existente es su estado (por ejemplo, de "Aceptado" a "Aceptado y
verificado" cuando la prueba que lo respalda pasa).

## Fases

Desde el 2026-10-31 cada fase es un paquete del [ROADMAP](./plan/ROADMAP.md) con su mismo número.
El proyecto va por fases y no se salta a la siguiente sin cerrar la anterior. Cada
`phases/fase-N.md` lleva qué se hizo, las decisiones que no dieron para ADR, cómo probarlo a mano
y la deuda técnica que se asume a sabiendas.

- [Fase 0 · Cimientos](./phases/fase-0.md) — cerrada
- [Fase 1 · MVP CRUD local a la nube](./phases/fase-1.md) — cerrada
- [Fase 2 · Colaboración en tiempo real](./phases/fase-2.md) — cerrada
- [Fase 3 · Imágenes y pulido UX](./phases/fase-3.md) — cerrada
- [Fase 4 · Robustez y offline](./phases/fase-4.md) — cerrada
- [Fase 5 · Endurecimiento antes de publicar](./phases/fase-5.md) — cerrada
- [Fase 6 · Catálogo de productos y reparto de gastos](./phases/fase-6.md) — cerrada (bloque A verificado el 2026-08-24; bloque B verificado en dos móviles el 2026-09-04)
- [Fase 7 · Gestión de miembros (RF-11 y RF-12)](./phases/fase-7.md) — cerrada (verificada el 2026-09-04)
- [Fase 8 · Exportar la lista a PDF (RF-8)](./phases/fase-8.md) — cerrada (código, tests y export superados)
- [Fase 9 · Observabilidad y release Android (Sentry + EAS)](./phases/fase-9.md) — cerrada (código, tests, export y docs completados)
- [Fase 10 · Notificaciones push colaborativas con Expo](./phases/fase-10.md) — cerrada (código, RLS 56/56, Realtime 18/18, tests y docs completados)
- [Fase 11 · Módulo de Recetas Compartidas y volcado a lista](./phases/fase-11.md) — cerrada (código, RLS 61/61, Realtime, tests y docs completados)
- [Fase 12 · Planificador Semanal de Menús y consolidación](./phases/fase-12.md) — cerrada (código, RLS 65/65, Realtime, tests y docs completados)
- [Fase 13 · Foto opcional en el alta y portada en recetas](./phases/fase-13.md) — código y tests completados
- [Fase 14 · Modo supermercado y agrupación por categorías (RF-16)](./phases/fase-14.md) — código y tests completados
- [Fase 15 · Varias listas a la vez](./phases/fase-15.md) — es el paquete T-15, abierto: pendientes los incrementos 5 y 7 a 12, y parte del guion en el emulador. Estado al día en [`plan/ROADMAP.md`](./plan/ROADMAP.md)
- [Fase 16 · Rediseño de todas las pantallas](./phases/fase-16.md) — es el paquete T-16, terminado el 2026-12-25: siete incrementos, vistos en el emulador

Las fases 0 → 4 son el MVP y se probaron en dispositivo con dos móviles; el resultado está en
[la guía de cierre](./guias/prueba-de-cierre-en-dispositivo.md).

## Guías

- [Configurar Supabase](./guias/configurar-supabase.md)
- [Ensayar una migración](./guias/ensayar-una-migracion.md)
- [Despliegue](./guias/despliegue.md)
- [E2E con Maestro](./guias/e2e-con-maestro.md)
- [Prueba de cierre en dispositivo](./guias/prueba-de-cierre-en-dispositivo.md)
- [Fuentes de datos del catálogo](./guias/fuentes-de-datos-del-catalogo.md) — qué hay publicado
  para sacar imagen y precio de los supermercados españoles, qué permite cada uno y qué números dio
  cada uno el 2026-08-07.
- [Medición de fuentes del catálogo](./guias/medicion-de-fuentes-del-catalogo.md) — cómo funciona el
  script que cuenta cuántos artículos reales encuentra cada fuente, y cómo volver a ejecutarlo. Es
  lo que decidió el [ADR-0013](./adr/ADR-0013-fuente-del-catalogo-mercadona.md).
- [Auditoría de dependencias](./guias/auditoria-dependencias.md) — revisión técnica exhaustiva de los 51 paquetes npm del proyecto para descartar software abandonado o vulnerable.
- [Verificación de arranque en frío](./guias/verificacion-arranque-en-frio.md) — metodología de medición del tiempo de inicio (< 3s) en Android con benchmarks y comandos ADB.
