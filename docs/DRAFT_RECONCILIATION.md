# Conciliación del borrador White Elephant — variantes y 3D

## Entradas verificadas
- Base anterior: `bcf103e5e9c41174d9be3dfa868741ccb0f798b5`.
- Tip anterior: `957d93312b03093e53e76112e6ebba49470a5cda`.
- Nueva base: `54532c116945258b8d77279e6711000ffb0db728`.
- `lovable drafts status` confirmó este borrador, su etiqueta y su nueva base. Se inspeccionaron `plan/restore/verify --help` antes de usarlos. No refresh, accept, publish, fetch, rebase, push ni modificación del borrador anterior.
- `plan` oficial identificó 31 rutas exclusivas y 18 compartidas. `restore` oficial recuperó 29 rutas no Drizzle; las rutas compartidas se combinaron como cambios de texto sobre main.
- `lov_database.migration_history inspect`: **28 entradas aplicadas, sin hallazgos**. `git diff --quiet <nueva-base> -- drizzle` confirma el contenido de main byte-exact.

## Disposición de cada cambio anterior
| Archivo | Resultado |
|---|---|
| `docs/PROJECT_CONTEXT.md` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `drizzle/migrations/0014_phase1_minimal_admin.sql` | Sustituido: 28 entradas aplicadas según inspección oficial; no editar 0014 ya aplicada ni alterar roles. El guard SELECT auth.users de la versión antigua solo era necesario antes de aplicarla en un borrador sin la cuenta. |
| `drizzle/migrations/0026_retry_pending_draft_migrations.sql` | Omitido como redundante: contenido exacto SELECT 1; inspección oficial confirma 28 entradas aplicadas sin hallazgos. No se renumera ni registra un reintento innecesario. |
| `src/app/language.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/cards/CardPages.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/cards/schema.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/celebrations/PlanTabs.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/celebrations/RequestFeedback.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/celebrations/api.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/invitations/StudioTab.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/invitations/api.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/features/santa/group-form.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/lib/confirmed-write.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/lib/ordered-draft.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/lib/site.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/lib/use-ordered-draft.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/locales/en/app.json` | Conservados textos corregidos de Inicio; además reemplazado texto futuro obsoleto de pages.games. |
| `src/locales/en/common.json` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/locales/es/app.json` | Conservados textos corregidos de Inicio; además reemplazado texto futuro obsoleto de pages.games. |
| `src/locales/es/common.json` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/card-publish-retry.test.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/confirmed-write.test.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/language-param.test.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/ordered-draft.test.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/plan-request-failures.test.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/santa-edit.test.tsx` | Adaptado: se conserva prueba de permisos/fechas/presupuesto, pero la expectativa antigua de prohibir edición tras sorteo se sustituye por la capacidad explícita de main, comprobada sin nuevo sorteo. |
| `src/test/setup.ts` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/studio-publish-retry.test.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/trivia-screen-errors.test.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/use-ordered-draft.test.tsx` | Restaurado byte-exact con lovable drafts restore; conserva la elección concreta anterior. |
| `src/test/we-screen-link.test.tsx` | Restaurado y adaptado: eliminado shift()! mediante una respuesta vacía explícita, sin cambiar las comprobaciones ni falsear éxito. |
| `AGENTS.md` | Combinado: reglas de OrderedDraft y Santa en notas de alcance; root conserva main y su presupuesto. |
| `docs/CHANGELOG.md` | Combinado: historial anterior y de main conservado como historial; estado vigente separado, sin promover resultados antiguos a pruebas de esta entrega. |
| `docs/DEVELOPMENT_STATUS.md` | Combinado: historial anterior y de main conservado como historial; estado vigente separado, sin promover resultados antiguos a pruebas de esta entrega. |
| `docs/NEXT_SESSION.md` | Combinado: historial anterior y de main conservado como historial; estado vigente separado, sin promover resultados antiguos a pruebas de esta entrega. |
| `docs/TESTING_REPORT.md` | Combinado: historial anterior y de main conservado como historial; estado vigente separado, sin promover resultados antiguos a pruebas de esta entrega. |
| `drizzle/migrations/meta/0026_snapshot.json` | Se conserva byte-exact el snapshot de main para 0026 real; el snapshot del no-op omitido no se incorpora. |
| `drizzle/migrations/meta/_journal.json` | Se conserva byte-exact el journal de main, incluidas 0026/0027. El no-op omitido no añade una entrada. |
| `roadmap.md` | Combinado: tareas anteriores conservadas en estado de main; nueva lista de trabajo y referencia a conciliación. |
| `src/features/elephant/HostPages.tsx` | Combinado: confirmedRow antes de navegar, limpieza durable de main, enlace con ?lang; conserva ModePicker/TwistPanel. Error de lectura con reintento. |
| `src/features/elephant/ScreenPage.tsx` | Combinado: error/reintento y aviso de último dato, tablero atenuado; variantes y nuevo adaptador 3D/fallback. |
| `src/features/santa/SantaPages.tsx` | Combinado: formulario seguro y groupFormValues antiguos, reintentos de deseos; se preserva edición tras sorteo y ss_reopen de main. El formulario nuevo sustituye la duplicación de EditGroup en pantalla, no se elimina el código anterior. |
| `src/features/santa/api.ts` | Combinado: deseos retry false y confirmación de eliminación junto a useUpdateGroup/useReopenGroup de main. |
| `src/features/trivia/TriviaPages.tsx` | Conservados reintentos de host/TV junto al tamaño TV vigente. |
| `src/integrations/supabase/types.ts` | Se conserva la generación vigente de main, con campos/RPC nuevos. El cambio antiguo eliminaba metadatos generados (ComputedFields/PostgrestVersion), debilitaba NonNullable y reemplazaba Args sin argumentos; no aportaba lógica de negocio. |
| `src/locales/en/elephant.json` | Combinado por hojas: mensajes de errores/reintento antiguos y todas las variantes de main; segmento de ruleta exacto y aviso sin puerta inventada. |
| `src/locales/en/santa.json` | Combinado por hojas: reintento/vacío/edición antiguos y avisos/redraw/edición de main; texto locked antiguo sin uso (main permite editar tras sorteo). |
| `src/locales/es/elephant.json` | Combinado por hojas: mensajes de errores/reintento antiguos y todas las variantes de main; segmento de ruleta exacto y aviso sin puerta inventada. |
| `src/locales/es/santa.json` | Combinado por hojas: reintento/vacío/edición antiguos y avisos/redraw/edición de main; texto locked antiguo sin uso (main permite editar tras sorteo). |

## Verificación oficial y límite
`lovable drafts verify` se ejecuta con las tres referencias explícitas. No puede certificar automáticamente combinaciones manuales, sustituciones de tipos generados ni la omisión justificada del no-op. Su salida se reporta literalmente en el informe de pruebas: no se modifica para fabricar un certificado. Las excepciones quedan enumeradas arriba; los tests y las comparaciones de main complementan, no reemplazan, la verificación oficial.

## Protección de datos
No se consultó ni copió auth.users, contraseñas, tokens o la celebración real del borrador anterior. No se asignaron roles ni Premium a Reyna. Las pruebas usan cuentas temporales nuevas en el backend local de este borrador; sus salas se registran por ID y se limpian individualmente. La comparación de referencias prueba ausencia de cambios en main y referencias del borrador anterior; no equivale a una lectura independiente de sus datos, que se dejó deliberadamente sin acceder.

## Resultado final oficial
`verify`: status **dropped**, 49 rutas revisadas, 9 excepciones explícitas y 15 combinaciones que requieren revisión. Las 9 excepciones son: 0014 aplicada sin editar; no-op SELECT 1 omitido; SQL snapshot/journal de main preservados; tipos generados vigentes; ES/EN app con corrección adicional de texto; test Santa actualizado a edición tras sorteo de main; test we-screen-link sin aserción no nula. No es un certificado automático; todas estas sustituciones están documentadas.

## Entrega y referencias
Implementación: commit `29c850b`. Diff desde la base nueva: 66 archivos, 2498 inserciones, 133 eliminaciones (incluye tests y evidencia). Referencias anteriores/main conservadas según refs-before.txt y comprobación posterior. Cuentas y salas temporales eliminadas por sus IDs; Premium temporal eliminado.
